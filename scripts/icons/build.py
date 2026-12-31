"""Build CrimeBookIcons.ttf from icons.mjs. 
Run from the repo root:
  python scripts/icons/build.py assets/fonts/CrimeBookIcons.ttf src/components/common/icon-glyphs.json
Needs: pip install fonttools skia-pathops"""
import functools,json,subprocess,sys,os
from pathops import Path,PathPen,op,PathOp,LineCap,LineJoin
from fontTools.svgLib.path import parse_path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
W=1.85
SCALE=1.06  # drawn area is 2.8-21.2, scaled about the centre to match the size of the old icons
here=os.path.dirname(os.path.abspath(__file__))
icons=json.loads(subprocess.check_output(['node',os.path.join(here,'icons.mjs')]))
def P(d):
    p=Path()
    if d: parse_path(d,p.getPen())
    return p
def stroke(d,w=W):
    out=Path(); z=32  # outlined at a larger scale, which keeps tight curves round
    # one subpath at a time, so neighbouring strokes union instead of cancelling
    for sub in ['M'+s for s in (d or '').split('M') if s.strip()]:
        p=Path(); parse_path(sub,TransformPen(p.getPen(),(z,0,0,z,0,0)))
        p.stroke(w*z,LineCap.ROUND_CAP,LineJoin.ROUND_JOIN,4); p.convertConicsToQuads(0.05)
        q=Path(); p.draw(TransformPen(q.getPen(),(1/z,0,0,1/z,0,0))); out=op(out,q,PathOp.UNION)
    return out
def fill(d):
    out=Path()
    for sub in ['M'+s for s in (d or '').split('M') if s.strip()]: out=op(out,P(sub),PathOp.UNION)
    return out
def dots(o):
    return fill(''.join(f'M{x-r} {y}A{r} {r} 0 1 0 {x+r} {y}A{r} {r} 0 1 0 {x-r} {y}Z' for x,y,r in o or []))
U=lambda *a:functools.reduce(lambda p,q:op(p,q,PathOp.UNION),a)
def slash(p,s): return op(op(p,stroke(s,W+3),PathOp.DIFFERENCE),stroke(s),PathOp.UNION) if s else p
glyphs={}
for n,i in icons.items():
    b,d,x,o,f,s=(i.get(k) for k in 'bdxofs')
    front,fd=i.get('p'),dots(i.get('pd')); gap=U(fill(front),stroke(front,W+2.6)) if front else None
    line=slash(U(stroke(b),stroke(d),stroke(x),dots(o),fill(f)),s)
    if front: line=U(op(line,gap,PathOp.DIFFERENCE),stroke(front),fd)
    if b and i.get('solid',True):
        inner=U(stroke(d),dots(o),fill(f))
        glyphs[n]=slash(op(U(fill(b),stroke(b),stroke(x)),inner,PathOp.DIFFERENCE),s)
        if front: glyphs[n]=U(op(glyphs[n],gap,PathOp.DIFFERENCE),op(U(fill(front),stroke(front)),fd,PathOp.DIFFERENCE))
        glyphs[n+'-outline']=line
    else: glyphs[n]=line
UPM=960; k=UPM/24
order=['.notdef']+list(glyphs); cmap={0xE000+j:n for j,n in enumerate(glyphs)}
gl={'.notdef':TTGlyphPen(None).glyph()}
for n,p in glyphs.items():
    p.simplify(fix_winding=True,clockwise=True)
    t=TTGlyphPen(None); p.draw(TransformPen(Cu2QuPen(t,0.6,reverse_direction=False),(k*SCALE,0,0,-k*SCALE,UPM/2*(1-SCALE),UPM/2*(1+SCALE)))); gl[n]=t.glyph()
fb=FontBuilder(UPM,isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(gl)
fb.setupHorizontalMetrics({n:(UPM,getattr(gl[n],'xMin',0) or 0) for n in order})
fb.setupHorizontalHeader(ascent=UPM,descent=0); fb.setupNameTable(dict(familyName='CrimeBookIcons',styleName='Regular',psName='CrimeBookIcons',fullName='CrimeBookIcons'))
fb.setupOS2(sTypoAscender=UPM,sTypoDescender=0,sTypoLineGap=0,usWinAscent=UPM,usWinDescent=0); fb.setupPost(); fb.save(sys.argv[1])
names={n:0xE000+j for j,n in enumerate(glyphs)}
# icons with one style answer to both names, so callers never have to know which is which
for n in list(glyphs):
    if not n.endswith('-outline'): names.setdefault(n+'-outline',names[n])
json.dump(names,open(sys.argv[2],'w'),indent=1); open(sys.argv[2],'a').write('\n')
print(len(glyphs),'glyphs',os.path.getsize(sys.argv[1]),'bytes')
