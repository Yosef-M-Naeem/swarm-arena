// Swarm Arena for Windows: one small exe that shows the game (embedded as a resource) in its own window.
// The page is drawn by the WebView2 runtime that is part of Windows 11 and of updated Windows 10.
//
// The game keeps its public address inside the app: requests to HOST are answered from this exe and never reach the network.
// So invite links and QR codes point at the real web version, saved progress has a fixed home, and it is a secure origin
// (clipboard, WebRTC, pointer lock, gamepads), all without a change in the game's source.
#define UNICODE
#define _UNICODE
#define WIN32_LEAN_AND_MEAN
#define _WIN32_WINNT 0x0A00
#include <windows.h>
#include <windowsx.h>
#include <shellapi.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <dwmapi.h>
#include <objbase.h>
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include <new>
#include <string>
#include "WebView2.h"

#define HOST L"https://yosef-m-naeem.github.io"
#define PAGE HOST L"/swarm-arena/plus/"
static const wchar_t TITLE[] = L"Swarm Arena", CLS[] = L"SwarmArenaWindow";
static const wchar_t RUNTIME_URL[] = L"https://go.microsoft.com/fwlink/p/?LinkId=2124703"; // Microsoft's official WebView2 installer
static const COLORREF BG = RGB(7, 8, 14); // the game's --bg

// ---------- small helpers ----------
template <class T> struct Ptr { // minimal COM smart pointer
  T *p = nullptr;
  Ptr() = default;
  Ptr(const Ptr &) = delete;
  Ptr &operator=(const Ptr &) = delete;
  ~Ptr() { reset(); }
  void reset() { if (p) { T *q = p; p = nullptr; q->Release(); } }
  void set(T *q) { if (q) q->AddRef(); reset(); p = q; }
  T **out() { reset(); return &p; }
  T *operator->() const { return p; }
  explicit operator bool() const { return p; }
};
template <class To, class From> static bool as(From *f, const IID &iid, Ptr<To> &to) { return f && SUCCEEDED(f->QueryInterface(iid, (void **)to.out())); }

template <class I, class... A> struct Callback final : I { // one COM event handler around a lambda
  LONG refs = 1; const IID &iid; std::function<HRESULT(A...)> fn;
  Callback(const IID &i, std::function<HRESULT(A...)> f) : iid(i), fn(std::move(f)) {}
  ULONG STDMETHODCALLTYPE AddRef() override { return InterlockedIncrement(&refs); }
  ULONG STDMETHODCALLTYPE Release() override { ULONG n = InterlockedDecrement(&refs); if (!n) delete this; return n; }
  HRESULT STDMETHODCALLTYPE QueryInterface(REFIID r, void **o) override {
    if (!o) return E_POINTER;
    if (r == IID_IUnknown || r == iid) { *o = this; AddRef(); return S_OK; }
    *o = nullptr; return E_NOINTERFACE; }
  HRESULT STDMETHODCALLTYPE Invoke(A... a) override { return fn(a...); }
};
#define DONE(Name, R) Callback<ICoreWebView2##Name##CompletedHandler, HRESULT, R>
#define EVENT(Name, Sender, Args) Callback<ICoreWebView2##Name##EventHandler, Sender *, Args *>
#define IID_DONE(Name) IID_ICoreWebView2##Name##CompletedHandler
#define IID_EVENT(Name) IID_ICoreWebView2##Name##EventHandler

static LPWSTR comStr(const wchar_t *s) { LPWSTR r; return SUCCEEDED(SHStrDupW(s, &r)) ? r : nullptr; }
template <class F> static std::wstring str(F get) { LPWSTR s = nullptr; std::wstring r; if (SUCCEEDED(get(&s)) && s) r = s; CoTaskMemFree(s); return r; }
static bool starts(const std::wstring &s, const wchar_t *p) { return s.compare(0, wcslen(p), p) == 0; }

struct Options final : ICoreWebView2EnvironmentOptions {
  LONG refs = 1;
  ULONG STDMETHODCALLTYPE AddRef() override { return InterlockedIncrement(&refs); }
  ULONG STDMETHODCALLTYPE Release() override { ULONG n = InterlockedDecrement(&refs); if (!n) delete this; return n; }
  HRESULT STDMETHODCALLTYPE QueryInterface(REFIID r, void **o) override {
    if (!o) return E_POINTER;
    if (r == IID_IUnknown || r == IID_ICoreWebView2EnvironmentOptions) { *o = this; AddRef(); return S_OK; }
    *o = nullptr; return E_NOINTERFACE; }
  // Sound may start without a click first; no browser extras.
  HRESULT STDMETHODCALLTYPE get_AdditionalBrowserArguments(LPWSTR *v) override { *v = comStr(L"--autoplay-policy=no-user-gesture-required --disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection"); return S_OK; }
  HRESULT STDMETHODCALLTYPE put_AdditionalBrowserArguments(LPCWSTR) override { return S_OK; }
  HRESULT STDMETHODCALLTYPE get_Language(LPWSTR *v) override { *v = nullptr; return S_OK; }
  HRESULT STDMETHODCALLTYPE put_Language(LPCWSTR) override { return S_OK; }
  HRESULT STDMETHODCALLTYPE get_TargetCompatibleBrowserVersion(LPWSTR *v) override { *v = comStr(L"100.0.1185.39"); return S_OK; } // newer features are looked up at run time
  HRESULT STDMETHODCALLTYPE put_TargetCompatibleBrowserVersion(LPCWSTR) override { return S_OK; }
  HRESULT STDMETHODCALLTYPE get_AllowSingleSignOnUsingOSPrimaryAccount(BOOL *v) override { *v = FALSE; return S_OK; }
  HRESULT STDMETHODCALLTYPE put_AllowSingleSignOnUsingOSPrimaryAccount(BOOL) override { return S_OK; }
};

// ---------- state ----------
static HWND wnd;
static HINSTANCE inst;
static Ptr<ICoreWebView2Environment> env;
static Ptr<ICoreWebView2Controller> ctl;
static Ptr<ICoreWebView2> web;
static std::wstring dataDir;
static bool shown, closing;

// ---------- window size, position and fullscreen (kept between runs) ----------
static struct { DWORD magic = 0x31415753; BOOL full = FALSE; WINDOWPLACEMENT wp = {sizeof(WINDOWPLACEMENT)}; } place;
static bool full;
static std::wstring placeFile() { return dataDir + L"\\window.dat"; }
static void savePlace() {
  if (!full) GetWindowPlacement(wnd, &place.wp); // in fullscreen it still holds the windowed position
  place.full = full;
  HANDLE f = CreateFileW(placeFile().c_str(), GENERIC_WRITE, 0, nullptr, CREATE_ALWAYS, 0, nullptr);
  if (f != INVALID_HANDLE_VALUE) { DWORD n; WriteFile(f, &place, sizeof place, &n, nullptr); CloseHandle(f); }
}
static bool loadPlace() {
  auto t = place; DWORD n = 0; HANDLE f = CreateFileW(placeFile().c_str(), GENERIC_READ, FILE_SHARE_READ, nullptr, OPEN_EXISTING, 0, nullptr);
  if (f == INVALID_HANDLE_VALUE) return false;
  BOOL ok = ReadFile(f, &t, sizeof t, &n, nullptr); CloseHandle(f);
  if (!ok || n != sizeof t || t.magic != place.magic || t.wp.length != sizeof(WINDOWPLACEMENT)) return false;
  const RECT &r = t.wp.rcNormalPosition;
  if (r.right - r.left < 200 || r.bottom - r.top < 150) return false;
  if (t.wp.showCmd != SW_SHOWMAXIMIZED) t.wp.showCmd = SW_SHOWNORMAL;
  place = t; return true;
}
static void setFull(bool on) {
  if (on == full) return;
  LONG style = GetWindowLongW(wnd, GWL_STYLE);
  if (on) {
    GetWindowPlacement(wnd, &place.wp);
    MONITORINFO mi = {sizeof mi}; GetMonitorInfoW(MonitorFromWindow(wnd, MONITOR_DEFAULTTONEAREST), &mi);
    full = true;
    SetWindowLongW(wnd, GWL_STYLE, style & ~WS_OVERLAPPEDWINDOW);
    SetWindowPos(wnd, HWND_TOP, mi.rcMonitor.left, mi.rcMonitor.top, mi.rcMonitor.right - mi.rcMonitor.left, mi.rcMonitor.bottom - mi.rcMonitor.top, SWP_NOOWNERZORDER | SWP_FRAMECHANGED);
  } else {
    full = false;
    SetWindowLongW(wnd, GWL_STYLE, style | WS_OVERLAPPEDWINDOW);
    SetWindowPlacement(wnd, &place.wp);
    SetWindowPos(wnd, nullptr, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOOWNERZORDER | SWP_FRAMECHANGED);
  }
}

// ---------- messages ----------
static void fail(const wchar_t *what, HRESULT hr) {
  wchar_t b[600]; swprintf(b, 600, L"%ls\n\nError code: 0x%08lX\n\nTry restarting the PC. If it keeps happening, install Microsoft's WebView2 again:\n%ls", what, (unsigned long)hr, RUNTIME_URL);
  MessageBoxW(wnd, b, TITLE, MB_OK | MB_ICONERROR); DestroyWindow(wnd);
}
static void runtimeMissing() {
  int r = MessageBoxW(wnd,
    L"Swarm Arena needs one free Microsoft part that this PC does not have yet: the WebView2 Runtime.\n\n"
    L"1. Press OK. The installer is downloaded from Microsoft.\n2. Open the downloaded file and wait until it finishes.\n3. Start Swarm Arena again.\n\n"
    L"You only do this once. The link, if you want to copy it (Ctrl+C):\nhttps://go.microsoft.com/fwlink/p/?LinkId=2124703",
    TITLE, MB_OKCANCEL | MB_ICONINFORMATION);
  if (r == IDOK) ShellExecuteW(wnd, L"open", RUNTIME_URL, nullptr, nullptr, SW_SHOWNORMAL);
  DestroyWindow(wnd);
}
static void openOutside(const std::wstring &u) { if (starts(u, L"https://") || starts(u, L"http://")) ShellExecuteW(wnd, L"open", u.c_str(), nullptr, nullptr, SW_SHOWNORMAL); }

// ---------- the page ----------
static bool resource(int id, const BYTE *&d, UINT &n) {
  HRSRC r = FindResourceW(inst, MAKEINTRESOURCEW(id), (LPCWSTR)RT_RCDATA); if (!r) return false;
  d = (const BYTE *)LockResource(LoadResource(inst, r)); n = SizeofResource(inst, r); return d && n;
}
static bool isPage(std::wstring u) { u = u.substr(0, u.find_first_of(L"?#")); return u == PAGE || u == PAGE L"index.html"; }
static HRESULT serve(ICoreWebView2WebResourceRequestedEventArgs *a) {
  Ptr<ICoreWebView2WebResourceRequest> q; if (FAILED(a->get_Request(q.out()))) return S_OK;
  std::wstring u = str([&](LPWSTR *s) { return q->get_Uri(s); }), path = u.substr(0, u.find_first_of(L"?#"));
  const BYTE *d = nullptr; UINT n = 0; const wchar_t *type = L"text/html; charset=utf-8"; bool ok = false;
  if (isPage(u)) ok = resource(101, d, n);
  else if (path == PAGE L"peerjs.min.js") { type = L"text/javascript; charset=utf-8"; ok = resource(102, d, n); }
  Ptr<IStream> body; if (ok) body.p = SHCreateMemStream(d, n);
  Ptr<ICoreWebView2WebResourceResponse> r;
  std::wstring head = std::wstring(L"Content-Type: ") + type + L"\r\nCache-Control: no-store";
  if (SUCCEEDED(env->CreateWebResourceResponse(body.p, ok ? 200 : 404, ok ? L"OK" : L"Not Found", head.c_str(), r.out()))) a->put_Response(r.p);
  return S_OK;
}
static bool appKey(UINT k, bool alt, bool repeat) { // keys the app itself uses; false: the game gets them
  if (k == VK_F11 || (k == VK_RETURN && alt)) { if (!repeat) setFull(!full); return true; }
  return false;
}
static void layout() {
  if (!ctl) return;
  RECT r; GetClientRect(wnd, &r);
  if (r.right > 0 && r.bottom > 0) ctl->put_Bounds(r);
}
static void reveal() { if (shown || !ctl) return; shown = true; ctl->put_IsVisible(TRUE); layout(); InvalidateRect(wnd, nullptr, FALSE); if (GetForegroundWindow() == wnd) ctl->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC); }

static HRESULT ready(HRESULT hr, ICoreWebView2Controller *c) {
  if (closing) { if (c) c->Close(); return S_OK; }
  if (FAILED(hr) || !c) { fail(L"The game window could not be started.", hr); return S_OK; }
  ctl.set(c); c->get_CoreWebView2(web.out());
  Ptr<ICoreWebView2Controller2> c2; if (as(c, IID_ICoreWebView2Controller2, c2)) c2->put_DefaultBackgroundColor({255, GetRValue(BG), GetGValue(BG), GetBValue(BG)});
  Ptr<ICoreWebView2Controller4> c4; if (as(c, IID_ICoreWebView2Controller4, c4)) c4->put_AllowExternalDrop(FALSE);

  Ptr<ICoreWebView2Settings> s;
  if (SUCCEEDED(web->get_Settings(s.out()))) {
    s->put_AreDefaultContextMenusEnabled(FALSE); s->put_AreDevToolsEnabled(FALSE); s->put_IsStatusBarEnabled(FALSE); s->put_IsZoomControlEnabled(FALSE);
    Ptr<ICoreWebView2Settings3> s3; if (as(s.p, IID_ICoreWebView2Settings3, s3)) s3->put_AreBrowserAcceleratorKeysEnabled(FALSE); // F5, Ctrl+R, Ctrl+P, Ctrl+F, zoom keys ...
    Ptr<ICoreWebView2Settings4> s4; if (as(s.p, IID_ICoreWebView2Settings4, s4)) { s4->put_IsGeneralAutofillEnabled(FALSE); s4->put_IsPasswordAutosaveEnabled(FALSE); }
    Ptr<ICoreWebView2Settings5> s5; if (as(s.p, IID_ICoreWebView2Settings5, s5)) s5->put_IsPinchZoomEnabled(FALSE);
    Ptr<ICoreWebView2Settings6> s6; if (as(s.p, IID_ICoreWebView2Settings6, s6)) s6->put_IsSwipeNavigationEnabled(FALSE);
  }
  EventRegistrationToken t;
  web->AddWebResourceRequestedFilter(HOST L"/*", COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL);
  web->add_WebResourceRequested(new EVENT(WebResourceRequested, ICoreWebView2, ICoreWebView2WebResourceRequestedEventArgs)(IID_EVENT(WebResourceRequested),
    [](ICoreWebView2 *, ICoreWebView2WebResourceRequestedEventArgs *a) { return serve(a); }), &t);
  // The window only ever shows the game; every other link opens in the normal browser.
  web->add_NavigationStarting(new EVENT(NavigationStarting, ICoreWebView2, ICoreWebView2NavigationStartingEventArgs)(IID_EVENT(NavigationStarting),
    [](ICoreWebView2 *, ICoreWebView2NavigationStartingEventArgs *a) {
      std::wstring u = str([&](LPWSTR *s) { return a->get_Uri(s); }); BOOL user = FALSE; a->get_IsUserInitiated(&user);
      if (!isPage(u)) { a->put_Cancel(TRUE); if (user) openOutside(u); }
      return S_OK; }), &t);
  web->add_NewWindowRequested(new EVENT(NewWindowRequested, ICoreWebView2, ICoreWebView2NewWindowRequestedEventArgs)(IID_EVENT(NewWindowRequested),
    [](ICoreWebView2 *, ICoreWebView2NewWindowRequestedEventArgs *a) {
      BOOL user = FALSE; a->get_IsUserInitiated(&user); a->put_Handled(TRUE);
      if (user) openOutside(str([&](LPWSTR *s) { return a->get_Uri(s); }));
      return S_OK; }), &t);
  web->add_NavigationCompleted(new EVENT(NavigationCompleted, ICoreWebView2, ICoreWebView2NavigationCompletedEventArgs)(IID_EVENT(NavigationCompleted),
    [](ICoreWebView2 *, ICoreWebView2NavigationCompletedEventArgs *) { reveal(); return S_OK; }), &t);
  web->add_PermissionRequested(new EVENT(PermissionRequested, ICoreWebView2, ICoreWebView2PermissionRequestedEventArgs)(IID_EVENT(PermissionRequested),
    [](ICoreWebView2 *, ICoreWebView2PermissionRequestedEventArgs *a) {
      COREWEBVIEW2_PERMISSION_KIND k = COREWEBVIEW2_PERMISSION_KIND_UNKNOWN_PERMISSION; a->get_PermissionKind(&k);
      switch (k) {
        case COREWEBVIEW2_PERMISSION_KIND_MICROPHONE: break; // only the player can say yes to this one: normal prompt
        case COREWEBVIEW2_PERMISSION_KIND_CLIPBOARD_READ: case COREWEBVIEW2_PERMISSION_KIND_AUTOPLAY: case COREWEBVIEW2_PERMISSION_KIND_PERSISTENT_STORAGE:
        case COREWEBVIEW2_PERMISSION_KIND_LOCAL_NETWORK: case COREWEBVIEW2_PERMISSION_KIND_LOOPBACK_NETWORK: // friends on the same Wi-Fi
        case COREWEBVIEW2_PERMISSION_KIND_MULTIPLE_AUTOMATIC_DOWNLOADS: a->put_State(COREWEBVIEW2_PERMISSION_STATE_ALLOW); break;
        default: a->put_State(COREWEBVIEW2_PERMISSION_STATE_DENY); // camera, location, notifications ...: the game never needs them
      }
      return S_OK; }), &t);
  web->add_ContainsFullScreenElementChanged(new EVENT(ContainsFullScreenElementChanged, ICoreWebView2, IUnknown)(IID_EVENT(ContainsFullScreenElementChanged),
    [](ICoreWebView2 *w, IUnknown *) { BOOL b = FALSE; w->get_ContainsFullScreenElement(&b); setFull(b); return S_OK; }), &t);
  web->add_ProcessFailed(new EVENT(ProcessFailed, ICoreWebView2, ICoreWebView2ProcessFailedEventArgs)(IID_EVENT(ProcessFailed),
    [](ICoreWebView2 *w, ICoreWebView2ProcessFailedEventArgs *a) {
      COREWEBVIEW2_PROCESS_FAILED_KIND k; if (FAILED(a->get_ProcessFailedKind(&k)) || closing) return S_OK;
      if (k == COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED) w->Navigate(PAGE); // back to the menu; progress is saved
      else if (k == COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED) PostMessageW(wnd, WM_APP, 0, 0);
      return S_OK; }), &t);
  c->add_AcceleratorKeyPressed(new EVENT(AcceleratorKeyPressed, ICoreWebView2Controller, ICoreWebView2AcceleratorKeyPressedEventArgs)(IID_EVENT(AcceleratorKeyPressed),
    [](ICoreWebView2Controller *, ICoreWebView2AcceleratorKeyPressedEventArgs *a) {
      COREWEBVIEW2_KEY_EVENT_KIND k; UINT v = 0; COREWEBVIEW2_PHYSICAL_KEY_STATUS st = {}; a->get_KeyEventKind(&k); a->get_VirtualKey(&v); a->get_PhysicalKeyStatus(&st);
      bool down = k == COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN || k == COREWEBVIEW2_KEY_EVENT_KIND_SYSTEM_KEY_DOWN;
      if (down && appKey(v, st.IsMenuKeyDown, st.WasKeyDown)) a->put_Handled(TRUE);
      return S_OK; }), &t);
  layout(); // stays hidden behind the loading screen until the page is in
  hr = web->Navigate(PAGE);
  if (FAILED(hr)) fail(L"The game could not be opened.", hr);
  return S_OK;
}

static void start() {
  LPWSTR ver = nullptr;
  HRESULT hr = GetAvailableCoreWebView2BrowserVersionString(nullptr, &ver);
  bool have = SUCCEEDED(hr) && ver; CoTaskMemFree(ver);
  if (!have) return runtimeMissing();
  auto *opt = new Options;
  hr = CreateCoreWebView2EnvironmentWithOptions(nullptr, dataDir.c_str(), opt,
    new DONE(CreateCoreWebView2Environment, ICoreWebView2Environment *)(IID_DONE(CreateCoreWebView2Environment), [](HRESULT hr, ICoreWebView2Environment *e) {
      if (closing) return S_OK;
      if (FAILED(hr) || !e) { fail(L"Microsoft WebView2, which draws the game, could not be started.", hr); return S_OK; }
      env.set(e);
      hr = e->CreateCoreWebView2Controller(wnd, new DONE(CreateCoreWebView2Controller, ICoreWebView2Controller *)(IID_DONE(CreateCoreWebView2Controller), ready));
      if (FAILED(hr)) fail(L"The game window could not be started.", hr);
      return S_OK; }));
  opt->Release();
  if (hr == HRESULT_FROM_WIN32(ERROR_FILE_NOT_FOUND)) runtimeMissing();
  else if (FAILED(hr)) fail(L"Microsoft WebView2, which draws the game, could not be started.", hr);
}

// ---------- window ----------
static void paintLoading(HDC dc) {
  RECT r; GetClientRect(wnd, &r);
  HBRUSH b = CreateSolidBrush(BG); FillRect(dc, &r, b); DeleteObject(b);
  int k = std::max(1, (int)GetDpiForWindow(wnd) / 96), n = 128 * k, x = (r.right - n) / 2, y = (r.bottom - n) / 2 - 20 * k;
  if (HICON i = (HICON)LoadImageW(inst, MAKEINTRESOURCEW(1), IMAGE_ICON, n, n, 0)) { DrawIconEx(dc, x, y, i, n, n, 0, nullptr, DI_NORMAL); DestroyIcon(i); }
  HFONT f = CreateFontW(-16 * k, 0, 0, 0, FW_BOLD, 0, 0, 0, DEFAULT_CHARSET, 0, 0, NONANTIALIASED_QUALITY, FIXED_PITCH, L"Consolas"), o = (HFONT)SelectObject(dc, f);
  SetBkMode(dc, TRANSPARENT); SetTextColor(dc, RGB(243, 194, 94)); SetTextCharacterExtra(dc, 3 * k);
  RECT t = {0, y + n + 16 * k, r.right, y + n + 60 * k}; DrawTextW(dc, L"LOADING", -1, &t, DT_CENTER | DT_SINGLELINE);
  SelectObject(dc, o); DeleteObject(f);
}
static LRESULT CALLBACK proc(HWND h, UINT m, WPARAM w, LPARAM l) {
  switch (m) {
    case WM_ERASEBKGND: return 1;
    case WM_PAINT: { PAINTSTRUCT p; HDC dc = BeginPaint(h, &p); if (!shown) paintLoading(dc); else { HBRUSH b = CreateSolidBrush(BG); FillRect(dc, &p.rcPaint, b); DeleteObject(b); } EndPaint(h, &p); return 0; }
    case WM_SIZE:
      if (ctl && shown) ctl->put_IsVisible(w != SIZE_MINIMIZED); // lets the game notice it is hidden (an online host keeps running)
      if (w != SIZE_MINIMIZED) layout();
      if (!shown) InvalidateRect(h, nullptr, FALSE);
      return 0;
    case WM_MOVE: case WM_MOVING: if (ctl) ctl->NotifyParentWindowPositionChanged(); break;
    case WM_DPICHANGED: { const RECT *r = (RECT *)l; if (!full) SetWindowPos(h, nullptr, r->left, r->top, r->right - r->left, r->bottom - r->top, SWP_NOZORDER | SWP_NOACTIVATE); return 0; }
    case WM_DISPLAYCHANGE: if (full) { MONITORINFO mi = {sizeof mi}; GetMonitorInfoW(MonitorFromWindow(h, MONITOR_DEFAULTTONEAREST), &mi); const RECT &r = mi.rcMonitor; SetWindowPos(h, nullptr, r.left, r.top, r.right - r.left, r.bottom - r.top, SWP_NOZORDER | SWP_NOACTIVATE); } break;
    case WM_GETMINMAXINFO: { UINT d = GetDpiForWindow(h); if (!d) d = 96; auto *i = (MINMAXINFO *)l; i->ptMinTrackSize = {MulDiv(480, d, 96), MulDiv(360, d, 96)}; return 0; }
    case WM_SETFOCUS: if (ctl && shown) ctl->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC); return 0;
    case WM_KEYDOWN: case WM_SYSKEYDOWN: if (appKey((UINT)w, m == WM_SYSKEYDOWN && (l & (1 << 29)), l & (1 << 30))) return 0; break;
    case WM_SYSCHAR: if (w == VK_RETURN) return 0; break; // no beep on Alt+Enter
    case WM_SYSCOMMAND: if ((w & 0xFFF0) == SC_KEYMENU && l == 0) return 0; break; // tapping Alt or F10 must not freeze the game in the window menu
    case WM_APP: fail(L"Microsoft WebView2 stopped unexpectedly. Your progress is saved; start the game again.", E_UNEXPECTED); return 0;
    case WM_CLOSE: savePlace(); DestroyWindow(h); return 0;
    case WM_QUERYENDSESSION: savePlace(); return TRUE;
    case WM_DESTROY: closing = true; web.reset(); if (ctl) ctl->Close(); ctl.reset(); env.reset(); PostQuitMessage(0); return 0;
  }
  return DefWindowProcW(h, m, w, l);
}

// ---------- never fail in silence: say what happened and keep it in %LOCALAPPDATA%\\SwarmArena\\crash.txt ----------
extern "C" ULONG _tls_index;
static LONG WINAPI crashed(EXCEPTION_POINTERS *e) {
  static LONG once; if (InterlockedExchange(&once, 1)) return EXCEPTION_EXECUTE_HANDLER;
  auto *x = e->ExceptionRecord; auto *c = e->ContextRecord; auto **tls = (void **)__readgsqword(0x58);
  wchar_t b[700], f[MAX_PATH]; swprintf(b, 700, L"Swarm Arena stopped. Please send a picture of this message.\n\ncode %08lX at %llX, address %llX\ntls %lu %p %p  rdx %llX rax %llX", x->ExceptionCode, (unsigned long long)((BYTE *)x->ExceptionAddress - (BYTE *)inst),
    (unsigned long long)(x->NumberParameters > 1 ? x->ExceptionInformation[1] : 0), _tls_index, (void *)tls, tls ? tls[_tls_index & 1023] : nullptr, (unsigned long long)c->Rdx, (unsigned long long)c->Rax);
  if (ExpandEnvironmentStringsW(L"%LOCALAPPDATA%\\SwarmArena\\crash.txt", f, MAX_PATH)) { HANDLE h = CreateFileW(f, GENERIC_WRITE, 0, nullptr, CREATE_ALWAYS, 0, nullptr); if (h != INVALID_HANDLE_VALUE) { DWORD n; WriteFile(h, b, (DWORD)(wcslen(b) * 2), &n, nullptr); CloseHandle(h); } }
  if (!GetEnvironmentVariableW(L"SWARM_TEST", nullptr, 0)) MessageBoxW(nullptr, b, TITLE, MB_OK | MB_ICONERROR);
  return EXCEPTION_EXECUTE_HANDLER;
}

int WINAPI wWinMain(HINSTANCE hi, HINSTANCE, LPWSTR, int) {
  inst = hi; SetUnhandledExceptionFilter(crashed);
  HANDLE mx = CreateMutexW(nullptr, FALSE, L"Local\\SwarmArenaGame");
  if (mx && GetLastError() == ERROR_ALREADY_EXISTS) { // already open: bring that window to the front
    if (HWND o = FindWindowW(CLS, nullptr)) { if (IsIconic(o)) ShowWindow(o, SW_RESTORE); SetForegroundWindow(o); return 0; }
  }
  if (FAILED(CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED))) return 1;
  PWSTR p = nullptr;
  if (SUCCEEDED(SHGetKnownFolderPath(FOLDERID_LocalAppData, KF_FLAG_CREATE, nullptr, &p))) dataDir = std::wstring(p) + L"\\SwarmArena";
  CoTaskMemFree(p);
  if (!dataDir.empty()) CreateDirectoryW(dataDir.c_str(), nullptr);
  SetEnvironmentVariableW(L"WEBVIEW2_DEFAULT_BACKGROUND_COLOR", L"FF07080E"); // dark from the very first frame

  WNDCLASSEXW c = {sizeof c}; c.lpfnWndProc = proc; c.hInstance = hi; c.lpszClassName = CLS; c.hCursor = LoadCursorW(nullptr, IDC_ARROW); c.hbrBackground = CreateSolidBrush(BG);
  c.hIcon = (HICON)LoadImageW(hi, MAKEINTRESOURCEW(1), IMAGE_ICON, GetSystemMetrics(SM_CXICON), GetSystemMetrics(SM_CYICON), 0);
  c.hIconSm = (HICON)LoadImageW(hi, MAKEINTRESOURCEW(1), IMAGE_ICON, GetSystemMetrics(SM_CXSMICON), GetSystemMetrics(SM_CYSMICON), 0);
  RegisterClassExW(&c);
  // First start: 1280x800, less on a small screen, centred.
  UINT dpi = GetDpiForSystem(); RECT wa; SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0);
  int ww = std::min(MulDiv(1280, dpi, 96), (int)(wa.right - wa.left) * 92 / 100), wh = std::min(MulDiv(800, dpi, 96), (int)(wa.bottom - wa.top) * 92 / 100);
  wnd = CreateWindowExW(0, CLS, TITLE, WS_OVERLAPPEDWINDOW | WS_CLIPCHILDREN, wa.left + (wa.right - wa.left - ww) / 2, wa.top + (wa.bottom - wa.top - wh) / 2, ww, wh, nullptr, nullptr, hi, nullptr);
  if (!wnd) return 1;
  BOOL dark = TRUE; DwmSetWindowAttribute(wnd, 20 /* DWMWA_USE_IMMERSIVE_DARK_MODE */, &dark, sizeof dark);
  if (loadPlace()) { SetWindowPlacement(wnd, &place.wp); if (place.full) setFull(true); } else ShowWindow(wnd, SW_SHOWNORMAL);
  ShowWindow(wnd, IsWindowVisible(wnd) ? SW_SHOW : SW_SHOWNORMAL); UpdateWindow(wnd); SetForegroundWindow(wnd);
  start();
  MSG m; while (GetMessageW(&m, nullptr, 0, 0) > 0) { TranslateMessage(&m); DispatchMessageW(&m); }
  CoUninitialize();
  return 0;
}

// ---------- what WebView2LoaderStatic.lib expects from the MSVC runtime (see msvc_shim.S) ----------
extern "C" {
void *swarm_new(size_t n) { void *p = malloc(n ? n : 1); if (!p) abort(); return p; }
void *swarm_new_nothrow(size_t n, const void *) { return malloc(n ? n : 1); }
void swarm_delete(void *p) { free(p); }
void swarm_abort(const char *, ...) { abort(); }
// Thread-safe function-local statics. The epoch stays at its start value, so every call takes the (cheap) locked path.
static SRWLOCK initLock = SRWLOCK_INIT; static CONDITION_VARIABLE initCv = CONDITION_VARIABLE_INIT;
void _Init_thread_header(int *g) { AcquireSRWLockExclusive(&initLock); while (*g == -1) SleepConditionVariableSRW(&initCv, &initLock, INFINITE, 0); if (*g == 0) *g = -1; ReleaseSRWLockExclusive(&initLock); }
void _Init_thread_footer(int *g) { AcquireSRWLockExclusive(&initLock); *g = 1; ReleaseSRWLockExclusive(&initLock); WakeAllConditionVariable(&initCv); }
void _Init_thread_abort(int *g) { AcquireSRWLockExclusive(&initLock); *g = 0; ReleaseSRWLockExclusive(&initLock); WakeAllConditionVariable(&initCv); }
}
