// PocketFold 10.4, 2026-12-20. SPDX-License-Identifier: GPL-2.0-or-later
// One WebAssembly instance per title (also across LoadExec).
#include <module/module.h>
#include <gxm/state.h>
#include <gxm/types.h>
#include <mem/functions.h>
#include <kernel/state.h>
#include "../../vita3k/modules/SceDisplay/SceDisplay.h"
#include "../../vita3k/modules/SceGxm/SceGxm.h"
#include <mutex>
#include <map>
#include <cmath>
#include <cstring>
#include <array>
namespace {
struct Fb {
    uint32_t base, bytes, other, reserved[6], pitch, width, height, format, index, unused[4], vsync, padding[3];
};
static_assert(sizeof(Fb)==0x58);
struct Session {
    std::mutex mutex;
    bool shell=false, drawing=false;
    int eventMode=0, users=0;
    Fb fb{};
};
Session session;
}
// Keep the local shell's event subscription. There is no host PS shell.
EXPORT(int, sceShellUtilInitEvents, int mode) {
    const std::lock_guard lock(session.mutex);
    session.shell=true;
    session.eventMode=mode;
    return 0;
}
EXPORT(int, sceGxmVshInitialize, uint32_t addr) {
    SceGxmInitializeParams params{};
    if (!addr || !mem_read(emuenv.mem,addr,&params,sizeof(params))) return SCE_GXM_ERROR_INVALID_POINTER;
    params.flags=0; // VSH flags do not have the ordinary GXM interpretation.
    return CALL_EXPORT(sceGxmInitialize,&params);
}
EXPORT(int, _sceSharedFbOpen, int index, int sdk) {
    const std::lock_guard lock(session.mutex);
    auto &fb=session.fb;
    if (!fb.base) {
        constexpr uint32_t bytes=4u<<20;
        uint32_t base=alloc_aligned(emuenv.mem,bytes,"SharedFb",256u<<10);
        if (!base) return -1;
        fb.base=base; fb.other=base+bytes/2; fb.bytes=bytes;
        fb.width=fb.pitch=960; fb.height=544; fb.index=1;
        fb.format=SCE_GXM_COLOR_FORMAT_U8U8U8U8_ABGR;
    }
    ++session.users;
    return 1;
}
EXPORT(int, sceSharedFbGetInfo, int id, uint32_t info) {
    const std::lock_guard lock(session.mutex);
    if (id!=1 || !session.users || !info) return -1;
    return mem_write(emuenv.mem,info,&session.fb,sizeof(Fb)) ? 0 : -1;
}
EXPORT(int, sceSharedFbBegin, int id, uint32_t info) {
    const std::lock_guard lock(session.mutex);
    if (id!=1 || !session.users || !info || !mem_write(emuenv.mem,info,&session.fb,sizeof(Fb))) return -1;
    session.drawing=true;
    return 0;
}
EXPORT(int, sceSharedFbEnd, int id) {
    const std::lock_guard lock(session.mutex);
    if (id!=1 || !session.users || !session.drawing) return -1;
    auto &fb=session.fb;
    SceDisplayFrameBuf frame{};
    frame.size=sizeof(frame);
    frame.base=Ptr<void>(fb.index ? fb.base : fb.other);
    frame.pitch=fb.pitch; frame.width=fb.width; frame.height=fb.height;
    frame.pixelformat=SCE_DISPLAY_PIXELFORMAT_A8B8G8R8;
    const auto status=CALL_EXPORT(_sceDisplaySetFrameBuf,&frame,SCE_DISPLAY_SETBUF_NEXTFRAME,nullptr);
    if (!status) {session.drawing=false; fb.index^=1;}
    return status;
}
EXPORT(int, sceSharedFbClose, int id) {
    const std::lock_guard lock(session.mutex);
    if (id!=1 || !session.users) return -1;
    if (!--session.users) session.drawing=false;
    // Keep the 4 MiB backing until worker teardown. Display may still use it.
    return 0;
}
#include "pf_font.h"
EXPORT(int, sceFontNewLib, uint32_t params, uint32_t error) {
    const std::lock_guard lock(face.mutex);
    uint32_t data[11]{};
    if(!params || !mem_read(emuenv.mem,params,data,sizeof(data)) || !face.init() || face.libs.size()>=64) {
        put(emuenv.mem,error,invalid); return 0;
    }
    if(error && put(emuenv.mem,error,0)) return 0;
    unsigned id=++face.next;
    face.libs.emplace(id,Library{std::clamp(data[1],1u,128u)});
    return id;
}
EXPORT(int, sceFontDoneLib, uint32_t lib) {
    const std::lock_guard lock(face.mutex);
    if(!face.libs.erase(lib)) return badlib;
    std::erase_if(face.fonts,[&](auto &v){return v.second==lib;});
    return 0;
}
EXPORT(int, sceFontOpen, uint32_t lib, int index, int mode, uint32_t error) {
    const std::lock_guard lock(face.mutex);
    if(!face.libs.count(lib) || index!=0) { put(emuenv.mem,error,invalid); return 0; }
    unsigned count=0;
    for(auto &item:face.fonts) count+=item.second==lib;
    if(count>=face.libs.at(lib).limit) { put(emuenv.mem,error,0x80460009u); return 0; }
    if(error && put(emuenv.mem,error,0)) return 0;
    unsigned id=++face.next;
    face.fonts.emplace(id,lib);
    return id;
}
EXPORT(int, sceFontClose, uint32_t font) {
    const std::lock_guard lock(face.mutex);
    return face.fonts.erase(font)?0:invalid;
}
EXPORT(int, sceFontFindOptimumFont, uint32_t lib, uint32_t style, uint32_t error) {
    const std::lock_guard lock(face.mutex);
    SceFontStyle query{};
    if(!face.libs.count(lib) || !style || !mem_read(emuenv.mem,style,&query,sizeof(query))) {
        put(emuenv.mem,error,invalid); return -1;
    }
    if(error && put(emuenv.mem,error,0)) return -1;
    return 0; // one built-in face
}
EXPORT(int, sceFontGetFontInfo, uint32_t font, uint32_t dst) {
    const std::lock_guard lock(face.mutex);
    if(!face.fonts.count(font))return invalid;
    SceFontInfo info{};
    info.fontStyle=face.style(face.fonts.at(font));
    info.maxGlyphWidth=info.maxGlyphHeight=40;
    info.maxGlyphWidthF=info.maxGlyphHeightF=40;
    info.maxGlyphWidthI=info.maxGlyphHeightI=40*64;
    info.maxGlyphAscenderI=info.maxGlyphTopYI=info.maxGlyphBaseYI=24*64;
    info.maxGlyphAscenderF=info.maxGlyphTopYF=info.maxGlyphBaseYF=24;
    info.maxGlyphDescenderF=-10; info.maxGlyphDescenderI=-10*64;
    info.maxGlyphAdvanceXI=40*64; info.maxGlyphAdvanceYI=22*64;
    info.maxGlyphAdvanceXF=40; info.maxGlyphAdvanceYF=22;
    info.charMapLength=face.tt.numGlyphs; info.BPP=8;
    return put(emuenv.mem,dst,info);
}
EXPORT(int, sceFontGetCharInfo, uint32_t font, uint32_t code, uint32_t dst) {
    const std::lock_guard lock(face.mutex);
    if(!face.fonts.count(font)||code>0x10ffff)return invalid;
    return put(emuenv.mem,dst,face.metrics(code));
}
EXPORT(int, sceFontGetCharImageRect, uint32_t font, uint32_t code, uint32_t dst) {
    const std::lock_guard lock(face.mutex);
    if(!face.fonts.count(font)||code>0x10ffff)return invalid;
    const auto m=face.metrics(code);
    SceFontImageRect rect{uint16_t(m.bitmapWidth),uint16_t(m.bitmapHeight)};
    return put(emuenv.mem,dst,rect);
}
EXPORT(int, sceFontGetCharGlyphImage, uint32_t font, uint32_t code, uint32_t dst) {
    return render(emuenv.mem,font,code,dst,0,0,65536,65536);
}
EXPORT(int, sceFontGetCharGlyphImage_Clip, uint32_t font, uint32_t code, uint32_t dst, int x, int y, int w, int h) {
    return render(emuenv.mem,font,code,dst,x,y,w,h);
}
EXPORT(int, sceFontGetFontList, uint32_t lib, uint32_t dst, int count) {
    const std::lock_guard lock(face.mutex);
    if(!face.libs.count(lib)||count<0)return invalid;
    if(!count)return 0;
    return put(emuenv.mem,dst,face.style(lib)) ? invalid : 1;
}
EXPORT(int, sceFontGetNumFontList, uint32_t lib, uint32_t error) {
    const std::lock_guard lock(face.mutex);
    if(!face.libs.count(lib)){put(emuenv.mem,error,badlib);return 0;}
    if(error && put(emuenv.mem,error,0)) return 0;
    return 1;
}
EXPORT(int, sceFontGetFontInfoByIndexNumber, uint32_t lib, uint32_t dst, int unknown, int index) {
    const std::lock_guard lock(face.mutex);
    if(!face.libs.count(lib)||index)return invalid;
    return put(emuenv.mem,dst,face.style(lib));
}
EXPORT(int, sceFontSetResolution, uint32_t lib, float x, float y) {
    const std::lock_guard lock(face.mutex);
    if(!face.libs.count(lib) || !(x>0 && y>0 && x<10000 && y<10000))return invalid;
    auto &l=face.libs.at(lib); l.x=x; l.y=y;
    return 0;
}
