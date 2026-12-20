uniform mat4 lightVP;
uniform sampler2D shadowMap;
uniform vec3 accent,secondary;
uniform vec3 lightDir;
uniform float shadowPass;
float visibility(vec3 p,vec3 n,float blur) {
    if(shadowPass>0.)return 1.;
    vec4 l=lightVP*vec4(p+n*.0022,1.);
    vec3 q=.5+.5*l.xyz/l.w;
    if(max(abs(q.x-.5),abs(q.y-.5))>.499)return 1.;
    float z=q.z-.00032-.00052*(1.-abs(dot(n,lightDir)));
    float v=0.;
    int taps=(p.y<-.004)?57:14;
    for(int i=0;i<taps;i++){
        float f=float(i)+.5,angle=f*2.39996;
        vec2 off=vec2(cos(angle),sin(angle))*sqrt(f/float(taps))*blur;
        float x=texture(shadowMap,q.xy+off).r;
        v+=smoothstep(-.00007,.00007,x-z);
    }
    return v/float(taps);
}
vec3 softbox(vec3 ray,vec3 center,vec3 up,vec2 size,float sigma,vec3 color){
    vec3 l=normalize(center),a=normalize(cross(up,l)),b=cross(l,a);
    vec2 q=abs(vec2(dot(a,ray),dot(b,ray)))/max(.001,dot(l,ray));
    vec2 v=(size-q)/sigma;
    v=.5+.5*v*inversesqrt(1.+v*v);
    return color*v.x*v.y*smoothstep(.02,.12,dot(l,ray));
}
vec3 room(vec3 ray,float rough,vec3 p){
    float bl=.018+rough*rough*1.8;
    vec3 up=vec3(0.,1.,0.);
    vec3 r=vec3(.027,.032,.045)+vec3(.25,.24,.21)*smoothstep(-.04,.56,ray.y);
    r+=vec3(.15,.119,.098)*exp(-pow(abs(ray.y+.24)*4.,2.));
    r+=softbox(ray,vec3(-3.,4.,3.2)-.17*p,up,vec2(.54,.82),bl,vec3(7.4,6.55,5.71));
    r+=softbox(ray,vec3(2.,2.2,-3.9)-.29*p,up,vec2(.176,.944),bl,vec3(5.6,7.9,10.));
    r+=softbox(ray,vec3(-1.,2.4,-3.)-.16*p,up,vec2(.071,.75),bl,vec3(13.,8.6,5.2));
    r+=softbox(ray,vec3(5.,.6,1.)-.1*p,up,vec2(.18,.8),bl,vec3(4.3,3.,1.5));
    r+=softbox(ray,vec3(.1,4.,-.12),vec3(.5,.0,.6),vec2(.65,.21),bl,vec3(4.1,4.46,5.0));
    r+=softbox(ray,vec3(-.33,.31,3.),up,vec2(.65,.072),bl,vec3(2.8,2.9,3.));
    return r;
}
