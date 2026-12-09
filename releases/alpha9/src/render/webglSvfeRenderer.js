import { FractalPostProcessor } from "./fractalPostProcessor.js";
const VS=`#version 300 es
precision highp float;in vec3 aPos;uniform mat4 uMvp;uniform float uPoint;void main(){gl_Position=uMvp*vec4(aPos,1.0);gl_PointSize=uPoint;}`;
const FS=`#version 300 es
precision mediump float;uniform vec4 uColor;out vec4 outColor;void main(){outColor=uColor;}`;
function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
function program(gl){const p=gl.createProgram();gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,VS));gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;}
function perspective(fovy,aspect,n,f){const t=1/Math.tan(fovy/2),nf=1/(n-f);return new Float32Array([t/aspect,0,0,0,0,t,0,0,0,0,(f+n)*nf,-1,0,0,2*f*n*nf,0]);}
function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[0*4+r]*b[c*4+0]+a[1*4+r]*b[c*4+1]+a[2*4+r]*b[c*4+2]+a[3*4+r]*b[c*4+3];return o;}
function view(cx,cy,cz,yaw,pitch){const cyw=Math.cos(yaw),syw=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);const fx=syw*cp,fy=sp,fz=-cyw*cp;const rx=cyw,rz=syw;const ux=-syw*sp,uy=cp,uz=cyw*sp;return new Float32Array([rx,ux,-fx,0,0,uy,-fy,0,rz,uz,-fz,0,-rx*cx-rz*cz,-ux*cx-uy*cy-uz*cz,fx*cx+fy*cy+fz*cz,1]);}
export class WebGLSVFERenderer{
  constructor(canvas){
    this.canvas=canvas;
    this.gl=canvas.getContext('webgl2',{antialias:true});
    if(!this.gl)throw new Error('WebGL2 unavailable');
    this.p=program(this.gl);
    this.buf=this.gl.createBuffer();
    this.a=this.gl.getAttribLocation(this.p,'aPos');
    this.mvp=this.gl.getUniformLocation(this.p,'uMvp');
    this.color=this.gl.getUniformLocation(this.p,'uColor');
    this.point=this.gl.getUniformLocation(this.p,'uPoint');
    this.post=new FractalPostProcessor(this.gl);
    this.gl.enable(this.gl.DEPTH_TEST);
  }
  render(scene,camera,{fractal=null,timeSeconds=0}={}){
    const gl=this.gl,c=this.canvas;
    const dpr=Math.min(2,devicePixelRatio||1),
      w=Math.max(1,Math.floor(c.clientWidth*dpr)),
      h=Math.max(1,Math.floor(c.clientHeight*dpr));
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;}

    this.post.begin(w,h);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(.025,.028,.032,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.p);
    const mvp=mul(perspective(Math.PI/3,w/h,.1,250),view(camera.x,camera.y,camera.z,camera.yaw,camera.pitch));
    gl.uniformMatrix4fv(this.mvp,false,mvp);

    const grid=[];
    for(let i=-48;i<=48;i+=4){
      grid.push(-48,0,i,48,0,i,i,0,-48,i,0,48);
    }
    this.draw(grid,gl.LINES,[.22,.25,.22,1],1);

    const pts=[];
    for(const o of scene.objects)pts.push(o.x,o.y+o.scale*.7,o.z);
    this.draw(pts,gl.POINTS,[.65,.49,.34,1],6*dpr);

    const p=scene.player;
    this.draw([p.x,p.y+1.2,p.z],gl.POINTS,[.92,.88,.76,1],13*dpr);

    this.post.end(fractal||{},timeSeconds);
  }
  draw(data,mode,color,size){const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(this.a);gl.vertexAttribPointer(this.a,3,gl.FLOAT,false,0,0);gl.uniform4fv(this.color,color);gl.uniform1f(this.point,size);gl.drawArrays(mode,0,data.length/3);}
  dispose(){const gl=this.gl;this.post?.dispose();gl.deleteBuffer(this.buf);gl.deleteProgram(this.p);}
}
