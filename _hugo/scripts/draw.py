"""Rebuild the original vector plots used as section illustrations."""
from pathlib import Path
from random import Random
from math import sin,cos,pi,exp,sqrt

out=Path(__file__).resolve().parents[1]/"static"
(out/"art").mkdir(exist_ok=True)
r=Random(12376)

def svg(label,body,w=320,h=200):
    (out/label).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" fill="none" stroke-linecap="round" stroke-linejoin="round">{body}</svg>\n')
def line(points,color,width,opacity=1):
    return f'<polyline points="'+' '.join(f'{x:.1f},{y:.1f}' for x,y in points)+f'" stroke="{color}" stroke-width="{width}" opacity="{opacity:.2f}"/>'
def dot(x,y,r,c,a=1):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{c}" opacity="{a:.2f}"/>'
def base(c):
    return f'<rect width="320" height="200" fill="{c}"/>'
ink='#204cc5'
# The logomark consists of three shifted Gaussian curves.
mark=''
for j,c in enumerate(['#93b9ff','#5086f5',ink]):
    mark+=line([(x,33-26*exp(-((x-12-j*8)/6.4)**2)) for x in range(2,39)],c,2.65)
svg('mark.svg',mark,40,40)

# Multiple trajectories start in noise and converge to two modes.
s=base('#edf3ff')
for i in range(24):
    y0=r.uniform(19,178)
    target=51 if y0<100 else 148
    pts=[]
    e=0.
    for x in range(39):
        t=x/38;e=e*.71+r.gauss(0,8.5)
        y=target+(1-t)*(y0-target)+e*(1-t)**1.12+16*sin(2*pi*t)*(1 if target==51 else -1)
        pts.append((20+279*t,max(12,min(y,188))))
    s+=line(pts,('#285fce' if target==51 else '#6a57b9'),1.5,.53)
    s+=dot(*pts[0],2.1,ink,.7)
for y in (51,148): s+=dot(299,y,5,ink)
svg('art/paths.svg',s)

# Nested contour lines of a two-well potential.
s=base('#f1effc')
for j in range(28):
    a=10+j*6.7;b=6+j*3.95
    pts=[]
    for i in range(100):
        t=i*pi/49.5
        pts.append((160+a*cos(t)+b*.42*sin(2*t),96+b*sin(t)+a*.22*sin(2*t)-.29*a*cos(t)))
    s+=line(pts,'#513baa',1.65,.41+.25*(1+cos(j*.57)))
s+=dot(160,96,4,'#513baa')
svg('art/contour.svg',s)

s=base('#e6f6f2')
past=[(0,125)]
for i in range(1,43):past.append((3.5*i,121+16*sin(i*.29)-i-14*sin(i*.6)+r.uniform(-9,9)))
for j in range(25):
    p=[past[-1]];d=0.
    for i in range(1,52):
        d=.92*d+r.gauss(0,3.5)
        p.append((147+i*3.5,past[-1][1]+d+(j-10)*sqrt(i)*.66-14*sin(i*.17)))
    s+=line(p,'#008779',1.6,.35)
s+='<path d="M147 16v168" stroke="#508e85" stroke-width="1.6" stroke-dasharray="4 6"/>'
s+=line(past,'#145c62',3.1)+dot(*past[-1],4.5,'#145c62')
svg('art/wave.svg',s)
s=base('#fef3e8')
for i in range(9):
    a=35+i*29;b=44+(8-i)*29
    for j in range(9):
        s+=f'<path d="M{a} 154 C{a} 99,{35+29*j} 100,{35+29*j} 46" stroke="#bb5426" opacity="{r.uniform(.10,.62):.2f}" stroke-width="{r.uniform(.9,2.4):.1f}"/>'
    for y in [46,154]:s+=dot(a,y,5.7,'#aa4d22')
svg('art/attention.svg',s)
s=base('#edf1fd')
for j in range(14):
    s+=line([(x,163-44*exp(-((x-75-j*6)/35)**2)-(118-j*4)*exp(-((x-190-j*5)/42)**2)) for x in range(0,326,4)],ink,1.9,.67)
svg('art/density.svg',s)
# A continuum of paths with noisy initial conditions.
s=''
for j in range(46):
    u=j/45; p=[]
    for i in range(94):
        t=i/93
        y=101+(49-27*t)*sin(6.8*t-2.95*u+.7)+28*sin(6.3*t+1.9*u-1)+74*(u-.5)*cos(8*t-.7)
        x=60+t*312
        if i<20 and r.random()>(i/20)**2: s+=dot(x-r.random()*(23-i)*2.4, y+r.gauss(0,1)*(25-i),r.uniform(.5,1.6),ink,r.uniform(.12,.68))
        else:p.append((x,y))
    s+=line(p,ink,.87,.62)
svg('art/flow.svg',s,390,205)
