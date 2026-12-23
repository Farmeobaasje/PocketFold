// PocketFold 10.4. SPDX-License-Identifier: GPL-2.0-or-later
// Guest structures follow Vita3K ScePgf.cpp. All pointers and handles are 32-bit.
// Only the bundled DejaVu Sans is parsed. No guest font bytes reach stb.
#define STB_TRUETYPE_IMPLEMENTATION
#define STBTT_STATIC
#include "../../external/stb/stb_truetype.h"
namespace {
struct SceFontStyle {
    float fontH;
    float fontV;
    float fontHRes;
    float fontVRes;
    float fontWeight;
    unsigned short fontFamily;
    unsigned short fontStyle;
    unsigned short fontStyleSub;
    unsigned short fontLanguage;
    unsigned short fontRegion;
    unsigned short fontCountry;
    char fontName[64];
    char fontFileName[64];
    unsigned int fontAttributes;
    unsigned int fontExpire;
};

struct SceFontInfo {
    unsigned int maxGlyphWidthI;
    unsigned int maxGlyphHeightI;
    unsigned int maxGlyphAscenderI;
    unsigned int maxGlyphDescenderI;
    unsigned int maxGlyphLeftXI;
    unsigned int maxGlyphBaseYI;
    unsigned int minGlyphCenterXI;
    unsigned int maxGlyphTopYI;
    unsigned int maxGlyphAdvanceXI;
    unsigned int maxGlyphAdvanceYI;
    float maxGlyphWidthF;
    float maxGlyphHeightF;
    float maxGlyphAscenderF;
    float maxGlyphDescenderF;
    float maxGlyphLeftXF;
    float maxGlyphBaseYF;
    float minGlyphCenterXF;
    float maxGlyphTopYF;
    float maxGlyphAdvanceXF;
    float maxGlyphAdvanceYF;
    short maxGlyphWidth;
    short maxGlyphHeight;
    unsigned int charMapLength; // Number of elements in the font's charmap.
    unsigned int shadowMapLength; // Number of elements in the font's shadow charmap.
    SceFontStyle fontStyle;
    uint8_t BPP; // Font's BPP.
    uint8_t pad[3];
};

struct SceFontGlyphImage {
    unsigned int pixelFormat;
    int xPos64;
    int yPos64;
    unsigned short bufWidth;
    unsigned short bufHeight;
    unsigned short bytesPerLine;
    unsigned short pad;
    unsigned int bufferPtr;
};

struct SceFontImageRect {
    unsigned short width;
    unsigned short height;
};

struct SceFontCharInfo {
    unsigned int bitmapWidth;
    unsigned int bitmapHeight;
    unsigned int bitmapLeft;
    unsigned int bitmapTop;
    unsigned int sfp26Width;
    unsigned int sfp26Height;
    int sfp26Ascender;
    int sfp26Descender;
    int sfp26BearingHX;
    int sfp26BearingHY;
    int sfp26BearingVX;
    int sfp26BearingVY;
    int sfp26AdvanceH;
    int sfp26AdvanceV;
    short shadowFlags;
    short shadowId;
};

static_assert(sizeof(SceFontStyle)==168 && sizeof(SceFontInfo)==264 && sizeof(SceFontCharInfo)==60 && sizeof(SceFontGlyphImage)==24);
constexpr unsigned char fontData[] = {
#include "pf_data.inc"
};
constexpr int invalid=int(0x80460003u), badlib=int(0x80460002u);
struct Library { unsigned limit; float x=128, y=128; };
struct Face {
    std::mutex mutex;
    std::map<unsigned,Library> libs;
    std::map<unsigned,unsigned> fonts;
    unsigned next=0x5000;
    stbtt_fontinfo tt{};
    float scale=0;
    bool init(){
        if(scale) return true;
        if(!stbtt_InitFont(&tt,fontData,0)) return false;
        scale=stbtt_ScaleForPixelHeight(&tt,22);
        return scale>0;
    }
    SceFontStyle style(unsigned id) {
        SceFontStyle s{};
        auto &l=libs.at(id);
        s.fontH=22*72/l.x; s.fontV=22*72/l.y; s.fontHRes=l.x; s.fontVRes=l.y;
        s.fontFamily=s.fontStyle=1; s.fontLanguage=2;
        std::strcpy(s.fontName,"DejaVu Sans");
        std::strcpy(s.fontFileName,"DejaVuSans.ttf");
        return s;
    }
    SceFontCharInfo metrics(unsigned code) {
        int a,b,x,y,r,d;
        stbtt_GetCodepointHMetrics(&tt,code,&a,&b);
        stbtt_GetCodepointBitmapBox(&tt,code,scale,scale,&x,&y,&r,&d);
        SceFontCharInfo m{};
        m.bitmapWidth=r-x; m.bitmapHeight=d-y; m.bitmapLeft=x; m.bitmapTop=-y;
        m.sfp26Width=(r-x)*64; m.sfp26Height=(d-y)*64;
        m.sfp26Ascender=-y*64; m.sfp26Descender=-d*64;
        m.sfp26BearingHX=x*64; m.sfp26BearingHY=-y*64;
        m.sfp26AdvanceH=int(a*scale*64+0.5f); m.sfp26AdvanceV=22*64;
        m.shadowId=-1;
        return m;
    }
};
Face face;
template<typename T> int put(MemState &mem, uint32_t dst, const T &obj) {
    return dst && mem_write(mem,dst,&obj,sizeof(obj)) ? 0 : invalid;
}
int render(MemState &mem, uint32_t font, uint32_t code, uint32_t dst,int x,int y,int w,int h) {
    const std::lock_guard lock(face.mutex);
    SceFontGlyphImage im{};
    if(!face.fonts.count(font) || code>0x10ffff || !dst || !mem_read(mem,dst,&im,sizeof(im)) ||
        !im.bufferPtr || im.pixelFormat>4 || w<0 || h<0) return invalid;
    const unsigned step=im.pixelFormat==4?4:im.pixelFormat==3?3:1;
    const bool packed=im.pixelFormat<2;
    if(im.bytesPerLine < (packed ? (im.bufWidth+1u)/2 : im.bufWidth*step)) return invalid;
    const auto m=face.metrics(code);
    if(!m.bitmapWidth || !m.bitmapHeight) return 0;
    if(m.bitmapWidth>64 || m.bitmapHeight>64) return invalid;
    uint8_t mask[64*64];
    stbtt_MakeCodepointBitmap(&face.tt,mask,m.bitmapWidth,m.bitmapHeight,64,face.scale,face.scale,code);
    for(int j=0;j<int(m.bitmapHeight);++j) {
        const int row=(im.yPos64>>6)+j;
        if(row<0 || row>=im.bufHeight || row<y || row>=int64_t(y)+h) continue;
        for(int i=0;i<int(m.bitmapWidth);++i) {
            const int col=(im.xPos64>>6)+i;
            if(col<0 || col>=im.bufWidth || col<x || col>=int64_t(x)+w) continue;
            uint64_t address=uint64_t(im.bufferPtr)+uint64_t(row)*im.bytesPerLine+(packed ? col/2 : col*step);
            if(address+step>0x100000000ull) return invalid;
            uint8_t a=mask[j*64+i], pixels[4]={a,a,a,a};
            if(packed) {
                unsigned shift=((col&1)^im.pixelFormat)*4;
                uint8_t old;
                if(!mem_read(mem,address,&old,1)) return invalid;
                pixels[0]=(old & ~(15<<shift)) | ((a>>4)<<shift);
            }
            if(!mem_write(mem,address,pixels,step)) return invalid;
        }
    }
    return 0;
}
} // namespace
