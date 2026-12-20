// All material channels come from the same Caldera bake.
// Blend finished radiance, never poses. Both evaluations share the same rest coordinates.
uniform sampler2D aColor,aData,aNormal,aHeight,aMetal,aOcclusion;
uniform sampler2D bColor,bData,bNormal,bHeight,bMetal,bOcclusion;
uniform sampler2D farFace;
uniform int aId,bId;
uniform float weight;
uniform vec2 pixels;
uniform vec3 cameraPosition;
uniform mat4 viewMatrix;
in mat3 frameW;
in vec3 posW,normalW,grainP,bindN;
in vec2 stitch;
flat in float typeId;
out vec4 frag;
struct Film {vec3 pigment;vec3 bump;float rough;float metal;float ao;float relief;};
vec4 triple(sampler2D x,vec3 q,vec3 w){
    return texture(x,q.zy)*w.x+texture(x,q.xz)*w.y+texture(x,q.xy)*w.z;
}
Film sampleCaldera(int id,sampler2D c,sampler2D n,sampler2D r,sampler2D m,sampler2D ao,sampler2D h){
    vec3 N=normalize(bindN);
    vec3 w=pow(max(abs(N),vec3(.001)),vec3(5.5));
    w/=w.x+w.y+w.z;
    float freq=id==7?1.61:id==4?1.8:id==10?1.75:id==13?1.35:id==1?1.68:
               id==3?1.55:id==2?1.55:id==11?1.46:id==15?1.74:1.41;
    vec3 q=(grainP+vec3(.117,.024,.21))*freq;
    vec3 col=srgbToLinear(triple(c,q,w).rgb);
    vec2 d1=texture(n,q.zy).xy*2.-1.;
    vec2 d2=texture(n,q.xz).xy*2.-1.;
    vec2 d3=texture(n,q.xy).xy*2.-1.;
    vec3 grad=w.x*vec3(0.,d1.y,d1.x)+w.y*vec3(d2.x,0.,d2.y)+w.z*vec3(d3,0.);
    vec3 bump=frameW*(grad-N*dot(grad,N));
    return Film(col,bump,triple(r,q,w).x,triple(m,q,w).x,triple(ao,q,w).x,triple(h,q,w).x);
}
vec3 glass(vec3 v,vec3 n,vec3 n0,Film f,float sh){
    vec2 screen=gl_FragCoord.xy/pixels;
    vec4 back=texture(farFace,screen);
    float dist=clamp(back.w-1./gl_FragCoord.w,.002,.34);
    float NoV=max(dot(n,v),0.);
    vec3 through=refract(-v,n,1./1.51);
    vec3 camT=(viewMatrix*vec4(through,0.)).xyz;
    vec2 st=screen+camT.xy*min(dist,.245)/2.45*vec2(pixels.y/pixels.x,1.)*.45;
    vec4 far2=texture(farFace,st);
    float use2=1.-smoothstep(.025,.088,abs(far2.w-back.w));
    vec3 face=normalize(mix(back.xyz,far2.xyz,.69*use2)+.0001*v);
    face=dot(face,through)>0.?-face:face;
    vec3 exitRay=refract(through,face,1.51);
    bool internal=dot(exitRay,exitRay)<.02;
    if(internal)exitRay=reflect(through,face);
    vec3 r=reflect(-v,n);
    vec3 reflectC=room(r,f.rough+.042,posW);
    vec3 transmit=room(exitRay,.171,posW);
    vec3 neutral=mix(vec3(.027,.033,.051),vec3(.208,.23,.249),smoothstep(-.47,.34,-exitRay.y));
    vec3 color=neutral*.55+transmit*(internal?.108:.214);
    vec3 extinction=mix(vec3(1.56,.41,.27),vec3(2.6,.72,.57),.6);
    vec3 transmission=exp(-dist*extinction)*(vec3(.9,.96,.99)+f.pigment*.08);
    float F=fresnelSchlick(NoV,vec3(.0413)).r;
    float rib=clamp(.83+.23*f.relief,.0,1.);
    color=mix(color*transmission*rib,reflectC,min(1.,F*1.41+.009));
    color+=vec3(1.21,1.26,1.32)*specularGGX(n,v,lightDir,.19,vec3(.0413))*sh;
    color+=.052*room(reflect(through,face),.23,posW)*transmission;
    return color*(.88+.12*sh)*(.81+.19*f.ao);
}
vec3 illuminate(int id,Film f,vec3 v,vec3 N,float sh){
    float gain=id==2?.84:id==9?.63:id==15?.59:id==13?.37:id==11?.74:id==4?.72:.95;
    if(typeId<.5&&grainP.y>.58)gain*=.78;
    vec3 n=normalize(N+gain*f.bump);
    if(dot(n,v)<.0)n=normalize(n+v*(.001-dot(n,v)));
    if(id==9)return glass(v,n,N,f,sh);
    float eye=max(dot(n,v),0.);
    float coat=id==15?.43:(id==4||id==1||id==10)?.23:0.;
    float sheen=id==13?.33:id==11?.17:0.;
    float metallic=f.metal;
    vec3 albedo=f.pigment;
    float rough=clamp(f.rough+.025,.115,.95);
    if(typeId>4.5&&typeId<5.5)rough+=.032;
    vec3 env=room(reflect(-v,n),rough,posW);
    vec3 F0=mix(vec3(.04),albedo,metallic);
    vec3 reflection=env*envBRDFApprox(F0,eye,rough);
    vec3 direct=shadePBR(n,v,lightDir,albedo,max(rough,.34),metallic)*vec3(1.98,1.88,1.79);
    vec3 fill=hemisphereLight(n,vec3(.401,.455,.505),vec3(.22,.177,.143));
    vec3 c=(1.-metallic)*albedo*fill;
    c+=reflection*mix(.87,.66,metallic)*(.38+.62*sh);
    c+=direct*sh;
    c+=.038*albedo*metallic;
    c+=coat*.083*room(reflect(-v,n),.155,posW)*(.4+.6*sh);
    c+=sheen*vec3(.92,.84,.74)*rimLight(n,v,3.8);
    vec3 rim=normalize(vec3(1.3,.63,-1.15));
    c+=albedo*(1.-metallic)*max(dot(n,rim),0.)*vec3(.61,.71,.91);
    c*=mix(.18,1.,f.ao)*mix(.90,1.10,f.relief);
    return c;
}
void main(){
    if(typeId>.5&&typeId<1.5){
       float edge=.412+.027*abs(sin(grainP.x*19.));
       if(grainP.y>edge||grainP.y<-.019)discard;
    }
    if(shadowPass>.5){
      frag=vec4(normalize(normalW),1./gl_FragCoord.w);
      return;
    }
    vec3 v=normalize(cameraPosition-posW),n=normalize(normalW);
    if(dot(v,n)<0.)n=-n;
    float sh=visibility(posW,n,.00132);
    Film a=sampleCaldera(aId,aColor,aNormal,aData,aMetal,aOcclusion,aHeight);
    vec3 c=illuminate(aId,a,v,n,sh);
    if(weight>0.){
      Film b=sampleCaldera(bId,bColor,bNormal,bData,bMetal,bOcclusion,bHeight);
      vec3 c2=illuminate(bId,b,v,n,sh);
      // Smooth optical mix with highlights kept local to each material.
      c=pow(mix(sqrt(max(c,vec3(0.))),sqrt(max(c2,vec3(0.))),weight),vec3(2.));
    }
    c*=.54+.46*smoothstep(-.019,.087,posW.y);
    frag=vec4(c,1.);
}
