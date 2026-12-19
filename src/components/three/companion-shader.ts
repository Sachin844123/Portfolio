// All positions are in design units. The portrait is lit by a virtual studio,
// so the soft boxes and amber kickers move across the shells with the viewer.
export const vertex = `
varying vec3 localPoint;
varying vec3 surface;
void main(){
  localPoint = position;
  surface = normalMatrix * normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

export const porcelain = `
varying vec3 localPoint;
varying vec3 surface;
uniform float daylight;
#ifdef HEAD
uniform vec2 look;
uniform vec4 expression;
uniform float illumination;
uniform float blink;
#endif

float boxLight(vec2 uv, vec2 extent, float blur){
  vec2 d=abs(uv)-extent;
  return 1.-smoothstep(-blur,blur,max(d.x,d.y));
}
float panels(vec2 uv){
  uv.x+=.3*uv.y;
  float strip=boxLight(uv,vec2(.129,.17),.018);
  return strip * (.52+.48*smoothstep(.0,.015,abs(uv.x+.07)));
}
void main(){
  vec3 n=normalize(surface);
  vec3 ray=reflect(vec3(0.,0.,-1.),n);
  float rim=pow(1.-clamp(n.z,0.,1.),2.);
  float top=clamp(.42+.55*n.y-.12*n.x+.26*n.z,0.,1.);
  vec3 gold=vec3(1.,.601,.209);
  vec3 color=mix(vec3(.49,.405,.342),vec3(.876,.85,.895),top);
  color+=.026*vec3(1.,.93,.65)*sin(5.*n.x+2.*n.y);
  float amber=pow(max(0.,dot(n,normalize(vec3(-1.,.26,.16)))),5.);
  float lower=pow(max(0.,dot(n,normalize(vec3(.87,-.58,.04)))),8.);
  color+=gold*(.31*amber+.28*lower);
  float edge=pow(max(0.,1.-abs(n.z-.27)),26.);
  color+=gold*(.4*edge+.61*rim)*(.25+amber+lower);
  vec2 uv=ray.xy;
  float key=panels(uv-vec2(.54,.69));
  float fill=panels(vec2(-uv.x,uv.y)-vec2(.78,.47));
  float spec=key*.231+fill*.258;
  spec+=.19*boxLight(vec2(uv.x-.64+.34*(uv.y-.46),uv.y-.46),vec2(.05,.115),.025);
  spec+=.26*exp(-18.*length(uv-vec2(-.63,.45)));
  spec+=.34*boxLight(uv-vec2(.0,.95),vec2(.51,.016),.018);
  color+=vec3(.85,.91,1.)*spec*smoothstep(-.22,.25,ray.z);
  color+=vec3(1.,.79,.53)*(.52*pow(max(0.,dot(ray,normalize(vec3(-.92,.13,-.36)))),45.));
  color=mix(color,color*.85,daylight*.5);
  color=mix(color,vec3(.27,.20,.14),daylight*rim*.68);

  #ifdef TORSO
    vec2 beam=vec2(n.x-.52+.43*(n.y-.3),n.y-.3);
    color+=vec3(.13,.14,.16)*boxLight(beam,vec2(.082,.18),.024)*smoothstep(.003,.015,abs(beam.x+.015));
    color+=vec3(.31,.23,.135)*boxLight(vec2(n.x+.84,n.y-.03),vec2(.02,.085),.028);
    color-=.11*exp(-abs(n.x-.87)*28.)*smoothstep(.25,.65,n.z);
    float collar=smoothstep(122.,150.,localPoint.y);
    color*=1.-.19*collar;
    if (localPoint.y>121. && length(localPoint.xz)<73.) {
      color=mix(vec3(.19,.12,.085),vec3(.76,.52,.31),.46-.37*n.x+.1*n.y);
    }
  #endif

  #ifdef HEAD
    // Evaluate the visor and its eyes on the curved head, in object space.
    vec2 p=localPoint.xy;
    vec2 oval=vec2(p.x/119.,(p.y+12.)/73.);
    oval.x*=1.+.068*oval.y;
    oval.y*=1.-.03*oval.y;
    float d=length(oval)-1.;
    if(localPoint.z>0. && d<.052){
      float aa=max(.006,fwidth(d));
      vec3 glass=vec3(.038,.034,.042)+.017*n.y;
      glass+=vec3(.95,.72,.48)*exp(-abs(d+.014)*120.)*.32;
      glass+=vec3(.9,.94,1.)*key*.16;
      glass+=vec3(1.,.73,.4)*fill*.14;
      glass+=vec3(1.,.65,.34)*boxLight(vec2(uv.x+.9-.4*(uv.y-.33),uv.y-.33),vec2(.014,.13),.012)*smoothstep(.08,.32,ray.z)*.83;
      glass+=gold*pow(max(0.,-n.x),9.)*.76;
      glass+=vec3(.085,.08,.09)*exp(-abs(d+.09)*60.)*max(0.,n.y);
      float side=sign(p.x);
      vec2 q=p-vec2(44.*side,-17.)-look;
      q.y-=side*expression.z;
      q.x/=18.*expression.x;
      q.y/=18.*expression.y;
      q.y-=expression.w*(.43-.98*q.x*q.x);
      q.y-=side*.19*q.x;
      q.y/=max(.065,blink);
      float eye=max(length(q)-1.,-q.y-.68+.16*q.x*q.x);
      float soft=max(fwidth(eye),.044);
      float light=1.-smoothstep(-soft,soft,eye);
      float glow=exp(-2.8*max(0.,eye));
      glass+=illumination*(vec3(.58,.97,1.)*light+vec3(.015,.39,.58)*glow*.64);
      color=mix(color,vec3(.49,.35,.21),1.-smoothstep(.012,.045,d));
      color=mix(color,glass,1.-smoothstep(-aa,aa,d));
    }
  #endif
  gl_FragColor=vec4(color,1.);
}`;
