/* The few MSVC runtime symbols Microsoft's WebView2LoaderStatic.lib expects, so mingw can link it (rest: main.cpp).
   No C++ exceptions are involved: that library is built without them. */
    .intel_syntax noprefix
    .data
    .balign 8
    .globl __security_cookie
__security_cookie: .quad 0x00002B992DDFA232
    .globl __guard_dispatch_icall_fptr
__guard_dispatch_icall_fptr: .quad swarm_icall

    .section .tls$,"dw"
    .balign 4
    .globl _Init_thread_epoch
_Init_thread_epoch: .long 0x80000000

    .text
/* Called just before a function returns: must not touch rax. */
    .globl __security_check_cookie
__security_check_cookie:
    cmp rcx, [rip + __security_cookie]
    jne 1f
    ret
1:  sub rsp, 40
    call abort
/* Control flow guard is off: jump straight to the target in rax. */
swarm_icall:
    jmp rax

/* C++ helpers under their MSVC names. */
    .macro alias name, to
    .globl "\name"
"\name": jmp \to
    .endm
    alias "??2@YAPEAX_KAEBUnothrow_t@std@@@Z", swarm_new_nothrow
    alias "??_U@YAPEAX_KAEBUnothrow_t@std@@@Z", swarm_new_nothrow
    alias "??_U@YAPEAX_K@Z", swarm_new
    alias "??3@YAXPEAX_K@Z", swarm_delete
    alias "??_V@YAXPEAX@Z", swarm_delete
    alias "??_V@YAXPEAX_K@Z", swarm_delete
    alias "?__libcpp_verbose_abort@__Cr@std@@YAXPEBDZZ", swarm_abort
    .globl "?nothrow@std@@3Unothrow_t@1@B"
"?nothrow@std@@3Unothrow_t@1@B": .quad 0
