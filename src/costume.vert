in float attachment;
vec3 surface(vec2 uv,float time){
    float a=uv.y*TAU;float u=uv.x;
    float s=sin(a),c=cos(a);
    if(attachment<3.){
       float l=attachment;
       float folds=.73*sin(24.*a+l*.45+u*.87)+.19*sin(48.*a-l*.32+u*.7)+.08*sin(72.*a+u*.32);
       float wind=.034*sin(a+.44+time*.48)+.018*cos(a*2.+time*.87);
       float r=.095+u*(.335-l*.014)+u*u*(.012*folds+.014*sin(a*4.+.3*l)+.009*cos(a*7.+time));
       float y=.155-l*.024-u*.080-.086*pow(max(0.,u),3.)+(.002+.019*u)*folds+u*wind;
       vec3 dress=(joint(time,1)*vec4(r*s,y,r*c*.948,1.)).xyz;
       float bias=-.174*cos(.69*time+.45);
       dress.y+=bias*(dress.x-joint(time,1)[3].x)*smoothstep(.05,.73,u);
       return dress;
    }
    float b=(u-.5)*3.14158;
    if(attachment==3.){
        float r=.050+.0016*sin(22.*a+5.*b);
        vec3 rel=vec3(r*s*cos(b),.144+r*sin(b),-.09+.054*c*cos(b));
        return (joint(time,6)*vec4(rel,1.)).xyz;
    }
    if(attachment==4.){
        float phi=mix(-.19+.55*c+.15*c*c,1.571,u);
        float r=1.+.014*sin(27.*a+6.*phi-8.*c)+.007*cos(39.*a-3.*phi-5.*c);
        vec3 rel=vec3(.089*r*s*cos(phi),.082+.118*sin(phi),.026+.119*r*c*cos(phi));
        return (joint(time,6)*vec4(rel,1.)).xyz;
    }
    if(attachment==5.){
        float h=u*.072;
        vec3 rel=vec3((.11+.015*u)*s,.101+h,(.086+.018*u)*c);
        return (joint(time,1)*vec4(rel,1.)).xyz;
    }
    int bone=attachment<7.?13:21;
    float f=u*3.14159265;
    vec3 sole=vec3(.006+.037*s*sin(f),-.044+.039*c*sin(f),.106+.092*cos(f));
    if(bone==21)sole.x=-sole.x;
    return (joint(time,bone)*vec4(sole,1.)).xyz;
}
void main(){
   float t=capture();
   vec2 uv=position.xy;
   vec3 p=surface(uv,t);
   vec3 a=surface(uv+vec2(.0004,0.),t)-surface(uv-vec2(.0004,0.),t);
   vec3 b=surface(uv+vec2(0.,.00017),t)-surface(uv-vec2(0.,.00017),t);
   stitch=vec2(uv.x,uv.y*TAU);
   typeId=attachment<3.?3.:(attachment<5.?5.:6.);
   int id=(attachment<3. || attachment==5.)?1:attachment<5.?6:attachment==6.?13:21;
   mat4 jointM=joint(t,id);
   frameW=mat3(jointM);
   grainP=transpose(frameW)*(p-jointM[3].xyz);
   // Keep the filament grain fixed to each pleat as the skirt flexes.
   if(attachment<3.){
       mat4 k=joint(0.,1);
       grainP=transpose(mat3(k))*(surface(uv,0.)-k[3].xyz);
   }else if(id==6)grainP+=vec3(0.,.6487,.0053);
   else if(id==13||id==21)grainP+=vec3(id==13?.1794:-.1794,-.8253,.0067);
   bindN=transpose(frameW)*axisSafe(cross(a,b));
   project(p,axisSafe(cross(a,b)),t);
}
