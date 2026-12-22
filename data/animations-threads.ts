// Fifth batch: animations inspired by open-source motion libraries (Remotion, Motion Canvas,
// Motion, Ola, Anime.js, Manim, Shifty, Two.js, Lottie, TweenJS, Lume, gifenc, Konva).
// Same shape as data/animations.ts; their Flutter, SwiftUI and Compose ports live in data/flutter.ts,
// data/swiftui.ts and data/compose.ts. Demos use the t* keyframes in app/globals.css.
// String.raw keeps code verbatim; snippets avoid JS interpolation syntax.
import type { Animation } from "@/lib/types";

const c = String.raw;

/** Reanimated 4 version of a gesture/worklet snippet: same code, one leading comment swapped */
const same = (code: string, note: string) => "// " + note + "\n" + code.split("\n").slice(1).join("\n");

const magneticButton = c`// Pull the button toward the finger while held and dragged nearby, then spring home
const MAX_PULL = 18;
const x = useSharedValue(0), y = useSharedValue(0);
const pressed = useSharedValue(false);

const pan = Gesture.Pan()
  .onBegin(() => { pressed.value = true; })
  .onUpdate((e) => {
    // Dampen distance so the button resists pulling past MAX_PULL
    x.value = Math.tanh(e.translationX / 60) * MAX_PULL;
    y.value = Math.tanh(e.translationY / 60) * MAX_PULL;
  })
  .onFinalize(() => {
    pressed.value = false;
    x.value = withSpring(0, { damping: 10, stiffness: 260 });
    y.value = withSpring(0, { damping: 10, stiffness: 260 });
  });

const style = useAnimatedStyle(() => ({
  transform: [
    { translateX: x.value },
    { translateY: y.value },
    { scale: withSpring(pressed.value ? 1.06 : 1) },
  ],
}));

<GestureDetector gesture={pan}>
  <Animated.View style={[styles.button, style]}>
    <Text style={styles.label}>Explore</Text>
  </Animated.View>
</GestureDetector>`;

const smoothChase = c`// Critically damped target chase: smoothly follows a moving point while preserving momentum
const targetX = useSharedValue(0), targetY = useSharedValue(0);
const x = useSharedValue(0), y = useSharedValue(0);
const vx = useSharedValue(0), vy = useSharedValue(0);

useFrameCallback((frame) => {
  const dt = Math.min((frame.timeSincePreviousFrame ?? 16) / 1000, 0.05);
  const stiffness = 120, damping = 22; // critical damping ~ 2 * sqrt(stiffness)
  const ax = (targetX.value - x.value) * stiffness - vx.value * damping;
  const ay = (targetY.value - y.value) * stiffness - vy.value * damping;
  vx.value += ax * dt;
  vy.value += ay * dt;
  x.value += vx.value * dt;
  y.value += vy.value * dt;
});

const pan = Gesture.Pan().onChange((e) => {
  targetX.value = e.x - 16;
  targetY.value = e.y - 16;
});

const reticle = useAnimatedStyle(() => ({
  transform: [{ translateX: x.value }, { translateY: y.value }],
}));

<GestureDetector gesture={pan}>
  <View style={styles.stage}>
    <Animated.View style={[styles.reticle, reticle]} />
  </View>
</GestureDetector>`;

const timelineScrub = c`// Drive a multi-part keyframed scene from a single 0..1 progress value (scrub or autoplay)
const progress = useSharedValue(0);
const TRACK = 220;

const pan = Gesture.Pan().onChange((e) => {
  progress.value = Math.min(Math.max(progress.value + e.changeX / TRACK, 0), 1);
});

const ring = useAnimatedStyle(() => ({
  transform: [
    { scale: interpolate(progress.value, [0, 0.5, 1], [0.5, 1.15, 1]) },
    { rotate: interpolate(progress.value, [0, 1], [0, 180]) + 'deg' },
  ],
  borderRadius: interpolate(progress.value, [0, 0.5, 1], [24, 8, 24]),
}));

const badge = useAnimatedStyle(() => ({
  opacity: interpolate(progress.value, [0.45, 0.7], [0, 1], Extrapolation.CLAMP),
  transform: [{ scale: interpolate(progress.value, [0.45, 0.75], [0.4, 1], Extrapolation.CLAMP) }],
}));

const thumb = useAnimatedStyle(() => ({
  transform: [{ translateX: progress.value * TRACK }],
}));

<View>
  <Animated.View style={[styles.ring, ring]} />
  <Animated.View style={[styles.badge, badge]} />
  <GestureDetector gesture={pan}>
    <View style={styles.track}><Animated.View style={[styles.thumb, thumb]} /></View>
  </GestureDetector>
</View>`;

const motionPath = c`// Move a view along a cubic Bezier curve and rotate it to face the path tangent
const t = useSharedValue(0);
const P0 = { x: 10, y: 70 }, P1 = { x: 55, y: -10 }, P2 = { x: 135, y: 120 }, P3 = { x: 190, y: 24 };

useEffect(() => {
  t.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.cubic) }), -1, true);
}, []);

const style = useAnimatedStyle(() => {
  const u = 1 - t.value;
  // Cubic Bezier position B(t)
  const x = u * u * u * P0.x + 3 * u * u * t.value * P1.x + 3 * u * t.value * t.value * P2.x + t.value ** 3 * P3.x;
  const y = u * u * u * P0.y + 3 * u * u * t.value * P1.y + 3 * u * t.value * t.value * P2.y + t.value ** 3 * P3.y;
  // First derivative B'(t) gives the tangent angle
  const dx = 3 * u * u * (P1.x - P0.x) + 6 * u * t.value * (P2.x - P1.x) + 3 * t.value * t.value * (P3.x - P2.x);
  const dy = 3 * u * u * (P1.y - P0.y) + 6 * u * t.value * (P2.y - P1.y) + 3 * t.value * t.value * (P3.y - P2.y);
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { transform: [{ translateX: x }, { translateY: y }, { rotate: deg + 'deg' }] };
});

<Animated.View style={[styles.arrow, style]} />`;

const orbit3d = c`// Orbit cards around a 3D ring: scale, opacity and zIndex follow each card's depth (cos)
const COUNT = 4;
const RADIUS = 76;
const angle = useSharedValue(0);

useEffect(() => {
  angle.value = withRepeat(withTiming(Math.PI * 2, { duration: 4800, easing: Easing.linear }), -1);
}, []);

function OrbitCard({ index }: { index: number }) {
  const offset = (index / COUNT) * Math.PI * 2;
  const style = useAnimatedStyle(() => {
    const a = angle.value + offset;
    const depth = Math.cos(a); // -1 in back, +1 in front
    return {
      zIndex: Math.round((depth + 1) * 10),
      opacity: interpolate(depth, [-1, 1], [0.35, 1]),
      transform: [
        { perspective: 600 },
        { translateX: Math.sin(a) * RADIUS },
        { translateY: depth * 12 },
        { scale: interpolate(depth, [-1, 1], [0.68, 1.08]) },
      ],
    };
  });
  return <Animated.View style={[styles.card, style]} />;
}`;

const transformBox = c`// Selection frame with drag-to-move, bottom-right resize handle and top rotation handle
const x = useSharedValue(0), y = useSharedValue(0);
const w = useSharedValue(110), h = useSharedValue(76);
const rot = useSharedValue(0);

const move = Gesture.Pan().onChange((e) => {
  x.value += e.changeX;
  y.value += e.changeY;
});

const resize = Gesture.Pan().onChange((e) => {
  w.value = Math.max(56, w.value + e.changeX);
  h.value = Math.max(44, h.value + e.changeY);
});

const rotate = Gesture.Pan().onChange((e) => {
  rot.value += e.changeX * 0.8;
});

const box = useAnimatedStyle(() => ({
  width: w.value,
  height: h.value,
  transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: rot.value + 'deg' }],
}));

<GestureDetector gesture={move}>
  <Animated.View style={[styles.frame, box]}>
    <GestureDetector gesture={rotate}><View style={styles.rotateKnob} /></GestureDetector>
    <GestureDetector gesture={resize}><View style={styles.resizeKnob} /></GestureDetector>
  </Animated.View>
</GestureDetector>`;

export const threads: Animation[] = [
  {
    id: "karaoke-captions",
    name: "Karaoke captions",
    level: "basic",
    description: "Highlight and pop each word of a caption in sequence, like timed video subtitles.",
    apis: ["withRepeat", "withTiming", "interpolate"],
    demo: '<div style="display:flex;gap:5px;align-items:center;font-weight:700;font-size:15px;color:var(--muted)"><span style="display:inline-block;animation:tKr1 2.4s ease-out infinite">Ship</span><span style="display:inline-block;animation:tKr2 2.4s ease-out infinite">smooth</span><span style="display:inline-block;animation:tKr3 2.4s ease-out infinite">60fps</span><span style="display:inline-block;animation:tKr4 2.4s ease-out infinite">motion</span></div>',
    code: c`// Active word index advances on a timer; each word springs up and lights up when active
const WORDS = ['Ship', 'smooth', '60fps', 'motion'];
const active = useSharedValue(0);

useEffect(() => {
  const id = setInterval(() => { active.value = (active.value + 1) % WORDS.length; }, 550);
  return () => clearInterval(id);
}, []);

function Word({ label, index }: { label: string; index: number }) {
  const style = useAnimatedStyle(() => {
    const on = active.value === index;
    return {
      color: on ? '#2F5BFF' : '#8A9A9C',
      transform: [{ scale: withSpring(on ? 1.18 : 1) }, { translateY: withSpring(on ? -3 : 0) }],
    };
  });
  return <Animated.Text style={[styles.word, style]}>{label}</Animated.Text>;
}`,
    codeV4: c`// Reanimated 4: CSS transitions animate each word when the active caption index changes
const [active, setActive] = useState(0);

{WORDS.map((word, i) => {
  const on = active === i;
  return (
    <Animated.Text
      key={word}
      style={[styles.word, {
        color: on ? '#2F5BFF' : '#8A9A9C',
        transform: [{ scale: on ? 1.18 : 1 }, { translateY: on ? -3 : 0 }],
        transitionProperty: ['transform', 'color'],
        transitionDuration: '180ms',
        transitionTimingFunction: 'ease-out',
      }]}>
      {word}
    </Animated.Text>
  );
})}`,
    apisV4: ["transitionProperty", "transitionDuration", "CSS transitions"],
  },
  {
    id: "marching-ants",
    name: "Marching ants",
    level: "basic",
    description: "An animated dashed selection border that marches continuously around a frame.",
    apis: ["useAnimatedProps", "strokeDashoffset", "withRepeat"],
    demo: '<svg width="136" height="76" viewBox="0 0 136 76"><rect x="4" y="4" width="128" height="68" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="8 6" style="animation:tMa .7s linear infinite"/></svg>',
    code: c`// Shift strokeDashoffset by one full dash+gap cycle (8 + 6 = 14) on repeat
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const offset = useSharedValue(0);

useEffect(() => {
  offset.value = withRepeat(withTiming(-14, { duration: 600, easing: Easing.linear }), -1);
}, []);

const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));

<Svg width={160} height={96} viewBox="0 0 160 96">
  <AnimatedRect
    x={4} y={4} width={152} height={88} rx={12}
    fill="rgba(47,91,255,0.08)" stroke="#2F5BFF" strokeWidth={2.5}
    strokeDasharray="8 6" animatedProps={animatedProps}
  />
</Svg>`,
    codeV4: c`// Reanimated 4: SVG strokeDashoffset still uses useAnimatedProps on the UI thread
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const offset = useSharedValue(0);

useEffect(() => {
  offset.value = withRepeat(withTiming(-14, { duration: 600, easing: Easing.linear }), -1);
}, []);

const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));

<Svg width={160} height={96} viewBox="0 0 160 96">
  <AnimatedRect
    x={4} y={4} width={152} height={88} rx={12}
    fill="rgba(47,91,255,0.08)" stroke="#2F5BFF" strokeWidth={2.5}
    strokeDasharray="8 6" animatedProps={animatedProps}
  />
</Svg>`,
    apisV4: ["useAnimatedProps", "strokeDashoffset", "withRepeat"],
  },
  {
    id: "sprite-steps",
    name: "Sprite sheet steps",
    level: "basic",
    description: "Step cleanly through discrete frames of a sprite sheet without interpolating between them.",
    apis: ["withRepeat", "Math.floor", "translateX"],
    demo: '<div style="width:44px;height:44px;overflow:hidden;border-radius:10px;border:2px solid var(--line);background:var(--surface)"><div style="display:flex;width:176px;height:44px;animation:tSp 1s steps(4) infinite"><div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center"><div style="width:14px;height:14px;border-radius:50%;background:var(--accent)"></div></div><div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center"><div style="width:22px;height:12px;border-radius:6px;background:var(--coral)"></div></div><div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center"><div style="width:22px;height:22px;border-radius:5px;transform:rotate(45deg);background:var(--accent)"></div></div><div style="width:44px;height:44px;display:flex;align-items:center;justify-content:center"><div style="width:12px;height:24px;border-radius:6px;background:var(--basic)"></div></div></div></div>',
    code: c`// Floor a 0..FRAMES linear ramp so the sprite strip jumps cleanly from frame to frame
const FRAMES = 6, FRAME_W = 48;
const progress = useSharedValue(0);

useEffect(() => {
  progress.value = withRepeat(withTiming(FRAMES, { duration: 720, easing: Easing.linear }), -1);
}, []);

const strip = useAnimatedStyle(() => ({
  transform: [{ translateX: -Math.floor(progress.value % FRAMES) * FRAME_W }],
}));

<View style={{ width: FRAME_W, height: FRAME_W, overflow: 'hidden' }}>
  <Animated.Image source={spriteSheet} style={[{ width: FRAME_W * FRAMES, height: FRAME_W }, strip]} />
</View>`,
    codeV4: c`// Reanimated 4: CSS animation with steps(FRAMES) jumps between discrete sprite frames
const FRAMES = 6, FRAME_W = 48;
const play = {
  from: { transform: [{ translateX: 0 }] },
  to: { transform: [{ translateX: -FRAME_W * FRAMES }] },
};

<View style={{ width: FRAME_W, height: FRAME_W, overflow: 'hidden' }}>
  <Animated.Image
    source={spriteSheet}
    style={[{ width: FRAME_W * FRAMES, height: FRAME_W }, {
      animationName: play,
      animationDuration: '720ms',
      animationIterationCount: 'infinite',
      animationTimingFunction: steps(FRAMES),
    }]}
  />
</View>`,
    apisV4: ["animationName", "steps()", "CSS animations"],
  },
  {
    id: "circumscribe",
    name: "Circumscribe highlight",
    level: "basic",
    description: "Draw a glowing border around an element to call attention to it, then erase it away.",
    apis: ["useAnimatedProps", "withSequence", "strokeDashoffset"],
    demo: '<div style="position:relative;width:124px;height:48px;display:flex;align-items:center;justify-content:center"><span style="font-weight:700;font-size:14px;color:var(--ink)">y = mx + b</span><svg width="124" height="48" viewBox="0 0 124 48" style="position:absolute;inset:0"><rect x="3" y="3" width="118" height="42" rx="10" fill="none" stroke="var(--coral)" stroke-width="3" stroke-linecap="round" stroke-dasharray="310" style="animation:tCi 2.4s ease-in-out infinite"/></svg></div>',
    code: c`// Sweep strokeDashoffset from +PERIM -> 0 (draw in) -> -PERIM (erase out)
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const PERIM = 310;
const p = useSharedValue(1);

const highlight = () => {
  p.value = 1;
  p.value = withSequence(
    withTiming(0, { duration: 550, easing: Easing.out(Easing.cubic) }),
    withDelay(350, withTiming(-1, { duration: 450, easing: Easing.in(Easing.cubic) })),
  );
};

const props = useAnimatedProps(() => ({ strokeDashoffset: p.value * PERIM }));

<View style={styles.wrap}>
  <Text style={styles.formula}>y = mx + b</Text>
  <Svg style={StyleSheet.absoluteFill} viewBox="0 0 124 48">
    <AnimatedRect x={3} y={3} width={118} height={42} rx={10} fill="none"
      stroke="#F2558A" strokeWidth={3} strokeDasharray={PERIM} animatedProps={props} />
  </Svg>
</View>`,
    codeV4: c`// Reanimated 4: SVG strokeDashoffset uses useAnimatedProps on the UI thread
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const PERIM = 310;
const p = useSharedValue(1);

const highlight = () => {
  p.value = 1;
  p.value = withSequence(
    withTiming(0, { duration: 550, easing: Easing.out(Easing.cubic) }),
    withDelay(350, withTiming(-1, { duration: 450, easing: Easing.in(Easing.cubic) })),
  );
};

const props = useAnimatedProps(() => ({ strokeDashoffset: p.value * PERIM }));

<View style={styles.wrap}>
  <Text style={styles.formula}>y = mx + b</Text>
  <Svg style={StyleSheet.absoluteFill} viewBox="0 0 124 48">
    <AnimatedRect x={3} y={3} width={118} height={42} rx={10} fill="none"
      stroke="#F2558A" strokeWidth={3} strokeDasharray={PERIM} animatedProps={props} />
  </Svg>
</View>`,
    apisV4: ["useAnimatedProps", "withSequence", "strokeDashoffset"],
  },
  {
    id: "stagger-grid",
    name: "Stagger grid ripple",
    level: "mid",
    description: "A 2D grid of tiles where a scale and color wave ripples radially outward from the center.",
    apis: ["withDelay", "withRepeat", "withSequence"],
    demo: '<div style="display:grid;grid-template-columns:repeat(5,16px);gap:5px"><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .32s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .22s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .16s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .22s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .32s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .22s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .11s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .08s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .11s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .22s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .16s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .08s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out 0s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .08s infinite"></div><div style="width:16px;height:16px;border-radius:4px;background:var(--line);animation:tSg 2s ease-in-out .16s infinite"></div></div>',
    code: c`// Delay each tile by its Euclidean distance from the grid center
const COLS = 5, ROWS = 3;
const cx = (COLS - 1) / 2, cy = (ROWS - 1) / 2;

function Tile({ col, row }: { col: number; row: number }) {
  const dist = Math.hypot(col - cx, row - cy);
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withDelay(
      dist * 80,
      withRepeat(withSequence(withTiming(1, { duration: 350 }), withTiming(0, { duration: 550 }), withDelay(700, withTiming(0, { duration: 0 }))), -1),
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(p.value, [0, 1], [1, 0.55]) }],
    backgroundColor: interpolateColor(p.value, [0, 1], ['#D7DFD4', '#2F5BFF']),
  }));
  return <Animated.View style={[styles.tile, style]} />;
}`,
    codeV4: c`// Reanimated 4: CSS animation with per-tile animationDelay computed from distance to center
const ripple = {
  '0%, 55%, 100%': { transform: [{ scale: 1 }], backgroundColor: '#D7DFD4' },
  '25%': { transform: [{ scale: 0.55 }], backgroundColor: '#2F5BFF' },
};

function Tile({ col, row }: { col: number; row: number }) {
  const dist = Math.hypot(col - 2, row - 1);
  return (
    <Animated.View
      style={[styles.tile, {
        animationName: ripple,
        animationDuration: '2s',
        animationDelay: Math.round(dist * 90) + 'ms',
        animationIterationCount: 'infinite',
        animationTimingFunction: 'ease-in-out',
      }]}
    />
  );
}`,
    apisV4: ["animationName", "animationDelay", "CSS animations"],
  },
  {
    id: "code-morph",
    name: "Code line focus",
    level: "mid",
    description: "Glide a spotlight bar between lines of a code block while dimming inactive lines.",
    apis: ["withSpring", "useAnimatedStyle", "opacity"],
    demo: '<div style="position:relative;width:154px;padding:8px 10px;border-radius:9px;background:var(--term);font-family:var(--f-mono);font-size:10px;line-height:18px;color:var(--term-fg)"><div style="position:absolute;left:5px;right:5px;height:18px;border-radius:4px;background:rgba(198,242,91,.18);border-left:2px solid var(--lime);animation:tCmB 3.2s ease-in-out infinite"></div><div style="position:relative;animation:tCm1 3.2s ease-in-out infinite">const v = useShared(0)</div><div style="position:relative;animation:tCm2 3.2s ease-in-out infinite">v.value = withSpring(1)</div><div style="position:relative;animation:tCm3 3.2s ease-in-out infinite">return &lt;Animated /&gt;</div></div>',
    code: c`// One activeLine shared value moves the highlight bar and dims every other line
const LINE_H = 24;
const activeLine = useSharedValue(0);

const focus = (line: number) => {
  activeLine.value = withSpring(line, { damping: 18, stiffness: 220 });
};

const bar = useAnimatedStyle(() => ({
  transform: [{ translateY: activeLine.value * LINE_H }],
}));

function CodeLine({ text, index }: { text: string; index: number }) {
  const style = useAnimatedStyle(() => {
    const dist = Math.abs(activeLine.value - index);
    return { opacity: interpolate(dist, [0, 1], [1, 0.32], Extrapolation.CLAMP) };
  });
  return <Animated.Text style={[styles.line, style]}>{text}</Animated.Text>;
}`,
    codeV4: c`// Reanimated 4: CSS transitions glide the spotlight bar and fade inactive lines on state change
const [activeLine, setActiveLine] = useState(0);

<View style={styles.codeBlock}>
  <Animated.View
    style={[styles.spotlight, {
      transform: [{ translateY: activeLine * LINE_H }],
      transitionProperty: 'transform',
      transitionDuration: '280ms',
      transitionTimingFunction: 'ease-out',
    }]}
  />
  {LINES.map((line, i) => (
    <Animated.Text
      key={i}
      style={[styles.line, {
        opacity: i === activeLine ? 1 : 0.32,
        transitionProperty: 'opacity',
        transitionDuration: '240ms',
      }]}>
      {line}
    </Animated.Text>
  ))}
</View>`,
    apisV4: ["transitionProperty", "transitionDuration", "CSS transitions"],
  },
  {
    id: "magnetic-button",
    name: "Magnetic button",
    level: "mid",
    description: "Pull a button softly toward the finger while dragged nearby, then spring it back on release.",
    apis: ["Gesture.Pan", "withSpring", "Math.tanh"],
    demo: '<div style="position:relative;width:140px;height:74px;display:flex;align-items:center;justify-content:center"><div style="width:94px;height:36px;border-radius:999px;background:var(--accent);color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;animation:tMgB 3s ease-in-out infinite">Explore</div><div style="position:absolute;width:14px;height:14px;border-radius:50%;border:2px solid var(--coral);background:rgba(242,85,138,.25);animation:tMgC 3s ease-in-out infinite"></div></div>',
    code: magneticButton,
    codeV4: same(magneticButton, "Reanimated 4: gesture-driven magnetic pull stays on the UI thread with shared values"),
    apisV4: ["Gesture.Pan", "withSpring", "Math.tanh"],
  },
  {
    id: "smooth-chase",
    name: "Smooth target chase",
    level: "mid",
    description: "A critically damped indicator that chases a moving target smoothly while preserving velocity.",
    apis: ["useFrameCallback", "Gesture.Pan", "useSharedValue"],
    demo: '<div style="position:relative;width:160px;height:80px"><div style="position:absolute;width:10px;height:10px;border-radius:50%;background:var(--coral);animation:tChT 3s ease-in-out infinite"></div><div style="position:absolute;width:26px;height:26px;border-radius:50%;border:2.5px solid var(--accent);background:rgba(47,91,255,.12);animation:tChF 3s ease-in-out infinite"></div></div>',
    code: smoothChase,
    codeV4: same(smoothChase, "Reanimated 4: per-frame damped physics runs via useFrameCallback on the UI thread"),
    apisV4: ["useFrameCallback", "Gesture.Pan", "useSharedValue"],
  },
  {
    id: "curve-plot",
    name: "Live curve plot",
    level: "mid",
    description: "Progressively plot a mathematical wave curve with a glowing dot riding the leading tip.",
    apis: ["useAnimatedProps", "withRepeat", "Math.sin"],
    demo: '<div style="position:relative;width:160px;height:76px"><svg width="160" height="76" viewBox="0 0 160 76"><line x1="8" y1="38" x2="152" y2="38" stroke="var(--line)" stroke-width="1"/><path d="M10 38 C 30 6, 50 6, 70 38 S 110 70, 130 38 S 150 18, 152 38" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-dasharray="210" style="animation:tCpP 2.6s ease-in-out infinite"/></svg><div style="position:absolute;width:10px;height:10px;border-radius:50%;background:var(--coral);box-shadow:0 0 0 4px rgba(242,85,138,.25);left:5px;top:33px;animation:tCpD 2.6s ease-in-out infinite"></div></div>',
    code: c`// Stroke dashoffset reveals the curve while the tracer dot tracks the same 0..1 progress
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const LEN = 210;
const p = useSharedValue(0);

useEffect(() => {
  p.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.cubic) }), -1);
}, []);

const pathProps = useAnimatedProps(() => ({ strokeDashoffset: (1 - p.value) * LEN }));
const dotProps = useAnimatedProps(() => {
  const x = 10 + p.value * 140;
  const y = 38 - Math.sin(p.value * Math.PI * 2) * 26;
  return { cx: x, cy: y };
});

<Svg width={160} height={76}>
  <AnimatedPath d={WAVE_PATH} stroke="#2F5BFF" strokeWidth={3} fill="none" strokeDasharray={LEN} animatedProps={pathProps} />
  <AnimatedCircle r={5} fill="#F2558A" animatedProps={dotProps} />
</Svg>`,
    codeV4: c`// Reanimated 4: SVG path reveal and tracer dot use useAnimatedProps on the UI thread
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const LEN = 210;
const p = useSharedValue(0);

useEffect(() => {
  p.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.cubic) }), -1);
}, []);

const pathProps = useAnimatedProps(() => ({ strokeDashoffset: (1 - p.value) * LEN }));
const dotProps = useAnimatedProps(() => {
  const x = 10 + p.value * 140;
  const y = 38 - Math.sin(p.value * Math.PI * 2) * 26;
  return { cx: x, cy: y };
});

<Svg width={160} height={76}>
  <AnimatedPath d={WAVE_PATH} stroke="#2F5BFF" strokeWidth={3} fill="none" strokeDasharray={LEN} animatedProps={pathProps} />
  <AnimatedCircle r={5} fill="#F2558A" animatedProps={dotProps} />
</Svg>`,
    apisV4: ["useAnimatedProps", "withRepeat", "Math.sin"],
  },
  {
    id: "timeline-scrub",
    name: "Scrubbed timeline",
    level: "mid",
    description: "Scrub a multi-part keyframed animation forward and backward with a single 0 to 1 slider.",
    apis: ["Gesture.Pan", "interpolate", "Extrapolation.CLAMP"],
    demo: '<div style="display:flex;flex-direction:column;align-items:center;gap:14px"><div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center"><div style="width:36px;height:36px;background:var(--accent);animation:tTlR 3s ease-in-out infinite"></div><div style="position:absolute;width:14px;height:14px;border-radius:50%;background:var(--lime);border:2px solid var(--ink);animation:tTlB 3s ease-in-out infinite"></div></div><div style="position:relative;width:130px;height:4px;border-radius:99px;background:var(--line)"><div style="position:absolute;top:-5px;width:14px;height:14px;border-radius:50%;background:var(--coral);animation:tTlS 3s ease-in-out infinite"></div></div></div>',
    code: timelineScrub,
    codeV4: same(timelineScrub, "Reanimated 4: scrub-driven keyframe interpolation stays on the UI thread with shared values"),
    apisV4: ["Gesture.Pan", "interpolate", "Extrapolation.CLAMP"],
  },
  {
    id: "motion-path",
    name: "Curved motion path",
    level: "adv",
    description: "Move an object along a cubic Bezier curve while auto-rotating it to match the path tangent.",
    apis: ["useAnimatedStyle", "Math.atan2", "withRepeat"],
    demo: '<div style="position:relative;width:170px;height:86px"><svg width="170" height="86" viewBox="0 0 170 86"><path d="M16 66 C 48 6, 118 82, 154 20" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="4 4"/></svg><div style="position:absolute;top:0;left:0;width:0;height:0;border-top:7px solid transparent;border-bottom:7px solid transparent;border-left:16px solid var(--accent);animation:tMp 2.6s ease-in-out infinite"></div></div>',
    code: motionPath,
    codeV4: same(motionPath, "Reanimated 4: parametric Bezier position and tangent rotation run in useAnimatedStyle"),
    apisV4: ["useAnimatedStyle", "Math.atan2", "withRepeat"],
  },
  {
    id: "orbit-3d",
    name: "3D perspective orbit",
    level: "adv",
    description: "Orbit cards around a 3D ring with depth-driven scale, opacity and stacking order.",
    apis: ["perspective", "Math.sin", "zIndex"],
    demo: '<div style="position:relative;width:160px;height:84px;display:flex;align-items:center;justify-content:center"><div style="position:absolute;width:30px;height:42px;border-radius:7px;background:var(--accent);animation:tOr1 3.6s linear infinite"></div><div style="position:absolute;width:30px;height:42px;border-radius:7px;background:var(--coral);animation:tOr2 3.6s linear infinite"></div><div style="position:absolute;width:30px;height:42px;border-radius:7px;background:var(--basic);animation:tOr3 3.6s linear infinite"></div><div style="position:absolute;width:30px;height:42px;border-radius:7px;background:var(--adv);animation:tOr4 3.6s linear infinite"></div></div>',
    code: orbit3d,
    codeV4: same(orbit3d, "Reanimated 4: continuous trig depth and zIndex sorting run in useAnimatedStyle"),
    apisV4: ["perspective", "Math.sin", "zIndex"],
  },
  {
    id: "transform-box",
    name: "Resize & rotate box",
    level: "adv",
    description: "An interactive selection frame with drag to move, a corner resize handle and a top rotation knob.",
    apis: ["Gesture.Pan", "useAnimatedStyle", "rotate"],
    demo: '<div style="position:relative;width:150px;height:86px;display:flex;align-items:center;justify-content:center"><div style="position:relative;border:2px solid var(--accent);background:rgba(47,91,255,.1);border-radius:4px;animation:tTb 3.4s ease-in-out infinite"><div style="position:absolute;top:-16px;left:50%;margin-left:-1px;width:2px;height:14px;background:var(--accent)"></div><div style="position:absolute;top:-22px;left:50%;margin-left:-5px;width:10px;height:10px;border-radius:50%;background:var(--coral)"></div><div style="position:absolute;right:-5px;bottom:-5px;width:10px;height:10px;border-radius:2px;background:var(--surface);border:2px solid var(--accent)"></div></div></div>',
    code: transformBox,
    codeV4: same(transformBox, "Reanimated 4: multi-handle pan gestures stay on the UI thread with shared values"),
    apisV4: ["Gesture.Pan", "useAnimatedStyle", "rotate"],
  },
];
