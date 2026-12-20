uniform sampler2D plate,depthImage;
uniform vec2 pixels;
uniform float glassWt;
in vec2 uv;
uniform sampler2D original,title;
uniform float labels,weight,single;
out vec4 frag;
float zAt(vec2 p){
 float d=texture(depthImage,p).r;return 6./(60.-d*59.9);
}
vec3 finish(vec2 uv){
 vec3 col=texture(plate,uv).rgb;
 float z=zAt(uv);
 if(z<14.){
   float occlusion=0.;
   for(int k=0;k<18;k++){
      float i=float(k)+.5,r=i/18.,a=i*2.399963;
      vec2 off=vec2(cos(a),sin(a))*(1.+r*r*28.)/pixels*pixels.y/1600.;
      float dz=z-zAt(uv+off);
      occlusion+=smoothstep(.006,.046,dz)*(1.-smoothstep(.06,.26,dz));
   }
   col*=1.-(.034-.026*glassWt)*occlusion;
 }
 vec2 p=(uv-.5)*vec2(1.,.84);
 col*=mix(1.09,.52,smoothstep(.06,.715,length(p)));
 vec3 c=tonemapAgX(col*1.01);
 c=clamp((c-.069)*1.08+.068,vec3(0.),vec3(1.));
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.116);
 return linearToSrgb(c)+ditherTPDF(gl_FragCoord.xy,0);
}
void main(){
 if(single>.5){frag=vec4(finish(uv),1.);return;}
 bool left=uv.x<.5;
 vec3 color=left?texture(original,vec2(uv.x*2.,uv.y)).rgb:finish(vec2(uv.x*2.-1.,uv.y));
 vec4 glyph=texture(title,uv);
 float change=left?1.:smoothstep(.025,.41,abs(weight-.5));
 frag=vec4(mix(color,glyph.rgb,glyph.a*change*labels),1.);
}
