precision highp float;
precision highp int;
uniform mat4 projectionMatrix,viewMatrix;
uniform highp sampler2D tape, inverseBind;
uniform float elapsed,shadowPass;
out mat3 frameW;
out vec3 bindN;
in vec3 position;

out vec3 posW,normalW,grainP;
out vec2 stitch;

flat out float typeId;
const float TAU=6.283185307;
vec3 axisSafe(vec3 a){return a*inversesqrt(max(1e-11,dot(a,a)));}
mat4 joint(float time,int bone){
    int frame=int(clamp(floor(time*120.+.5),0.,1200.));
    int row=bone*4;
    return mat4(texelFetch(tape,ivec2(frame,row+1),0),texelFetch(tape,ivec2(frame,row+2),0),
                texelFetch(tape,ivec2(frame,row+3),0),texelFetch(tape,ivec2(frame,row),0));
}

float capture(){return elapsed;}
void project(vec3 p,vec3 n,float t){
   p.y=max(p.y,-.006);
   posW=p;
   normalW=n;
   gl_Position=projectionMatrix*viewMatrix*vec4(posW,1.);
   if(shadowPass>1.5)gl_Position.z=-gl_Position.z;
}
