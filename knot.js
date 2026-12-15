// One interlocked surface turns toward the selected workflow. The static
// image stays in place until a pointer or keyboard actually enters the map.
(() => {
  const map = document.querySelector('.network');
  const poster = map.querySelector('.knot');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'knot';
  canvas.width = canvas.height = 512;
  canvas.setAttribute('aria-hidden','true');
  let draw, frame, failed = false;
  let x = 0, y = 0;
  function fallback() {
    cancelAnimationFrame(frame);
    canvas.remove();
    poster.hidden = false;
  }
  canvas.addEventListener('webglcontextlost', () => {
    failed = true;
    fallback();
  });
  reduced.addEventListener('change', fallback);

  function aim(port) {
    if (failed || reduced.matches || (!draw && !port)) return;
    if (!draw) {
      draw = prepare(canvas);
      if (!draw) { failed = true; return; }
    }
    const bounds = map.getBoundingClientRect();
    const button = port?.getBoundingClientRect();
    const toX = button ? (button.left + button.width/2 - bounds.left)/bounds.width - .5 : 0;
    const toY = button ? (button.top + button.height/2 - bounds.top)/bounds.height - .5 : 0;
    const fromX = x, fromY = y, start = performance.now();
    cancelAnimationFrame(frame);
    function turn(now) {
      const t = Math.min(1, Math.max(0,(now - start)/420));
      const ease = 1 - (1-t)**3;
      x = fromX + (toX-fromX)*ease;
      y = fromY + (toY-fromY)*ease;
      draw(.45+y, -.25+x, .94+x*.6);
      if (!canvas.isConnected) {
        poster.after(canvas);
        poster.hidden = true;
      }
      if (t < 1) frame = requestAnimationFrame(turn);
    }
    frame = requestAnimationFrame(turn);
  }
  for (const port of map.querySelectorAll('.port')) {
    port.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') aim(port); });
    port.addEventListener('focus', () => { if (port.matches(':focus-visible')) aim(port); });
    port.addEventListener('pointerleave', () => aim(null));
    port.addEventListener('blur', () => aim(null));
  }

  function prepare(canvas) {
    const gl = canvas.getContext('webgl2', {alpha:true, antialias:true, powerPreference:'low-power'});
    if (!gl) return null;
    const vertex = `#version 300 es
      precision highp float;
      layout(location=0) in vec2 uv;
      uniform vec3 rotation;
      uniform vec2 viewport;
      out vec3 point, normal, along;
      out vec2 st;
      out float shade;
      const float TAU = 6.28318530718;
      mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
      vec3 spine(float a){
        float r = 1. + .43*cos(a*3.);
        return vec3(r*cos(a*2.), r*sin(a*2.), .60*sin(a*3.));
      }
      vec3 surface(float a,float b) {
        vec3 mid = spine(a);
        vec3 t = normalize(spine(a+.001)-spine(a-.001));
        vec3 v = normalize(cross(t,vec3(0,0,1)));
        vec3 w = cross(t,v);
        vec2 profile = turn(.32*sin(3.*a)+.3)*vec2(.386*cos(b),.42*sin(b));
        vec3 p = mid + profile.x*v+profile.y*w;
        p.xy=turn(rotation.z)*p.xy;
        p.yz=turn(rotation.x)*p.yz;
        p.zx=turn(rotation.y)*p.zx;
        return p;
      }
      void main(){
        st=uv;
        vec2 ab=uv*TAU;
        point=surface(ab.x,ab.y);
        along=normalize(surface(ab.x+.002,ab.y)-surface(ab.x-.002,ab.y));
        vec3 across=surface(ab.x,ab.y+.002)-surface(ab.x,ab.y-.002);
        normal=normalize(cross(along,across));
        shade=smoothstep(.04,1.4,length(point));
        float perspective = 1. - point.z*.061;
        gl_Position=vec4(point.xy*viewport, -point.z*.24, perspective);
      }`;
    const fragment = `#version 300 es
      precision highp float;
      in vec3 point, normal, along;
      in vec2 st;
      in float shade;
      out vec4 outputColor;
      // Reflections of long studio lights, with a warm strip below and a cool skylight.
      float panel(float x,float w,float blur){return 1.-smoothstep(w,w+blur,abs(x));}
      vec3 studio(vec3 r) {
        float y=r.y+.19*r.x;
        vec3 light = vec3(.026,.028,.03);
        light += vec3(.53,.55,.57)*smoothstep(.04,.97,y);
        light += vec3(.66,.65,.61)*panel(y-.68,.16,.18)*smoothstep(-1.,.1,-r.z);
        light += vec3(.65,.66,.66)*panel(y-.39,.025,.055)*smoothstep(-.5,.68,r.x);
        light += vec3(.65,.69,.71)*panel(r.x+.78,.04,.22)*smoothstep(-.6,.42,r.z);
        light += vec3(.93,.86,.72)*panel(r.z+.24,.07,.19)*smoothstep(.1,.97,-y);
        light += vec3(1.,.68,.4)*panel(y+.48,.017,.053)*smoothstep(.08,.78,r.z);
        light += vec3(.55,.52,.48)*panel(y+.88,.025,.24);
        light += vec3(.27,.28,.25)*panel(r.z-.74,.1,.22)*smoothstep(.0,.9,-r.x);
        return light;
      }
      void main(){
        vec3 eye = normalize(vec3(0.,0.,16.4)-point);
        vec3 n = normalize(normal);
        if(dot(eye,n)<0.)n=-n;
        float fresnel=pow(1.-max(0.,dot(n,eye)),3.);
        // Turned grooves: fade subpixel details before they alias at grazing angles.
        float line = st.y*76.;
        float mask = 1.-smoothstep(.18,.62, fwidth(line));
        float edge = cos(line*6.2831853);
        vec3 dir = normalize(cross(n,along));
        vec3 milled = normalize(n+dir*.09*sin(line*6.2831853)*mask);
        vec3 r = reflect(-eye,milled);
        vec3 glint = studio(r);
        float depth = .62+.38*smoothstep(-1.3,.8,point.z);
        float ao = (.22+.78*shade)*depth;
        float diffuse = .46+.43*dot(n,normalize(vec3(-.6,.84,.7)));
        vec3 body = vec3(.24,.245,.25)*diffuse+glint*.86;
        body *= 1.-mask*.52*pow(.5+.5*edge,3.);
        body = mix(body,vec3(.88,.89,.9),.55*fresnel);
        outputColor = vec4(body*ao,1.);
      }`;
    const program = gl.createProgram();
    for (const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const cols=320, rows=88;
    const vertices=[], indices=[];
    for(let i=0;i<=cols;i++) {
      for(let j=0;j<=rows;j++) {
        vertices.push(i/cols,j/rows);
        if(i===cols||j===rows)continue;
        const a=i*(rows+1)+j, b=a+rows+1;
        indices.push(a,b,b+1, a,b+1,a+1);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
    const uniform = name => gl.getUniformLocation(program,name);
    const view=uniform('viewport'), turn=uniform('rotation');
    return function draw(x,y,z) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(turn,x,y,z);
      gl.uniform2f(view,.512*canvas.height/canvas.width,.512);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    };
  }
})();
