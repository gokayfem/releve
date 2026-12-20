in vec4 skinWeight,skinIndex;
in vec3 normal;
in float part;
mat4 deform(int k,float t){
    mat4 rest=mat4(texelFetch(inverseBind,ivec2(0,k),0),texelFetch(inverseBind,ivec2(1,k),0),
                   texelFetch(inverseBind,ivec2(2,k),0),texelFetch(inverseBind,ivec2(3,k),0));
    return joint(t,k)*rest;
}
void main(){
    float t=capture();
    mat4 m=skinWeight.x*deform(int(skinIndex.x),t);
    if(skinWeight.y>0.)m+=skinWeight.y*deform(int(skinIndex.y),t);
    if(skinWeight.z>0.)m+=skinWeight.z*deform(int(skinIndex.z),t);
    if(skinWeight.w>0.)m+=skinWeight.w*deform(int(skinIndex.w),t);
    vec3 q=position;
    // Overlapping cast panels form the bodice. The sole is brought to one
    // platform at the tip instead of exposing a fan of individual toes.
    if(part>.5&&part<1.5)q+=normal*.004;
    if(part<.5 && abs(q.x)<.17)q.z-=.011*smoothstep(.15,.27,q.y)*(1.-smoothstep(.37,.43,q.y));
    if(q.y<-.80){
        float f=smoothstep(.053,.14,q.z);
        q.x=mix(q.x,sign(q.x)*.182+(q.x-sign(q.x)*.182)*.58,f);
        q.z=min(.183,q.z+.003);
    }
    if(abs(q.x)>.407 && q.z>.133 && q.y<.2){
        vec3 wrist=vec3(sign(q.x)*.45771,.16005,.14823);
        vec3 axis=normalize(vec3(sign(q.x)*.047,-.101,.113));
        vec3 hand=q-wrist;
        float f=smoothstep(.055,.145,dot(axis,hand));
        q-=.38*f*(hand-dot(axis,hand)*axis);
        q.y-=.009*f*f;
    }
    vec3 world=(m*vec4(q,1.)).xyz;
    typeId=part;
    grainP=q;frameW=mat3(m);bindN=normal;
    stitch=vec2(.0);
    project(world,mat3(m)*normal,t);
}
