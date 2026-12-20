in vec2 uv;
uniform vec3 cameraPosition;
uniform mat4 invView;
uniform float glassWt;
uniform float elapsed;
uniform highp sampler2D tape;
vec2 toe(int k,float s){
    int frame=int(clamp(floor(elapsed*120.+.5),0.,1200.));
    int row=4*k;
    mat4 m=mat4(texelFetch(tape,ivec2(frame,row+1),0),texelFetch(tape,ivec2(frame,row+2),0),
                texelFetch(tape,ivec2(frame,row+3),0),texelFetch(tape,ivec2(frame,row),0));
    return (m*vec4(.006*s,-.051,.197,1.)).xz;
}
out vec4 frag;
void main(){
 vec4 fp=invView*vec4(uv*2.-1.,.8,1.);
 vec3 d=normalize(fp.xyz/fp.w-cameraPosition);
 vec2 p=(uv-.5)*vec2(.84,1.);
 float fall=dot(p,p);
 float grad=exp(-5.*dot(p-vec2(.06,.02),p-vec2(.06,.02)));
 vec3 c=mix(vec3(.009,.013,.022),vec3(.091,.122,.152),grad);
 c+=vec3(.088,.063,.044)*exp(-10.*dot(p+vec2(.34,-.23),p+vec2(.34,-.23)));
 c+=vec3(.008,.018,.031)*exp(-12.*dot(p-vec2(.31,.22),p-vec2(.31,.22)));
 if(d.y<-.0001){
    vec3 point=cameraPosition+(-cameraPosition.y-.006)/d.y*d;
    float r=length(point.xz);
    float sh=visibility(point,vec3(0.,1.,0.),.003+min(.029,r*.043));
    float haze=exp(-r*r*.36);
    float contact=exp(-dot(point.xz,point.xz)*43.);
    float feet=min(distance(point.xz,toe(13,1.)),distance(point.xz,toe(21,-1.)));
    vec3 floorCol=vec3(.055,.064,.072)+vec3(.074,.074,.085)*haze;
    floorCol*=1.-.47*(1.-sh)*exp(-.7*r)*mix(1.,.45,glassWt);
    floorCol*=1.-.63*contact;
    floorCol+=vec3(.03,.048,.066)*exp(-3.*abs(point.x+.5));
    floorCol*=1.-.91*exp(-feet*feet*565.);
    c=mix(c,floorCol,1.-smoothstep(.78,3.2,r));
 }
 frag=vec4(c*.344,1.);
}
