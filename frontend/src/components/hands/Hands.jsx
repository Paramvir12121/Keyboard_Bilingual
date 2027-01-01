import { useId } from 'react';

// Two hands from above. The palm and the thumb never move, so they are one outline. A finger is drawn from
// its knuckle to its tip, and `reach` moves the tip. Everything is a left hand; the right one is mirrored.

const PALM = 'M103 302Q102 307 104 334Q106 361 110 383Q115 404 122 423Q130 441 134 457Q139 472 136 536Q134 600 135 606L251 616Q254 613 255 608Q256 604 252 539Q248 474 248 470Q249 466 254 446Q260 427 262 423Q265 418 301 370Q338 322 348 297Q359 272 359 270Q359 268 359 265Q359 263 357 261Q355 258 353 257Q351 255 348 255Q345 255 343 255Q340 256 338 258Q335 260 323 277Q310 295 308 297Q306 298 303 299Q300 300 295 299Q289 298 287 297Q284 295 282 293Q281 291 278 284Q275 276 275 256L238 250Q228 254 224 255Q220 257 213 257Q206 256 181 262Q157 267 134 278Q110 289 107 293Q104 297 103 302Z';
const THUMB = [[322, 312], [346, 268], 18.5, 13.5];

// The knuckle, the tip on the home row, and half the width at the knuckle, the two joints and the tip
const FINGERS = {
  pinky: { from: [123, 306], to: [112, 176], widths: [17, 14.6, 13, 11] },
  ring: { from: [165, 287], to: [161, 140], widths: [19.5, 17, 15, 12.7] },
  middle: { from: [210, 279], to: [214, 127], widths: [20.5, 17.8, 15.8, 13.3] },
  index: { from: [255, 288], to: [268, 146], widths: [20, 17.4, 15.4, 12.9] },
};
const RIGHT = 780; // where the right hand is mirrored: x becomes RIGHT - x
const BOTTOM = 500;
const CAP = 38;
const NARROW_CAP = 28; // of several next to each other, so that they don't cover the next finger's

const round = (number) => Math.round(number * 10) / 10;
const angle = ([ax, ay], [bx, by]) => (Math.atan2(by - ay, bx - ax) * 180) / Math.PI + 90;

const jointsOf = ({ from: [x, y], to }, [dx, dy]) => {
  const [tipX, tipY] = [to[0] + dx, to[1] + dy];
  const bend = (tipX - x) * 0.2; // a finger bends a little outward, and straightens again at the tip
  const at = (part, bent) => [x + (tipX - x) * part + bend * bent, y + (tipY - y) * part];
  return [[x, y], at(0.44, 0.8), at(0.75, 0.55), [tipX, tipY]];
};

/** The outline of a finger: up on one side, round the tip, and down on the other. */
const outlineOf = (joints, widths) => {
  const side = (sign) => joints.map(([x, y], i) => {
    const [ax, ay] = joints[Math.max(i - 1, 0)];
    const [bx, by] = joints[Math.min(i + 1, 3)];
    const length = Math.hypot(bx - ax, by - ay);
    return [round(x - (sign * widths[i] * (by - ay)) / length), round(y + (sign * widths[i] * (bx - ax)) / length)];
  });
  const [up, down] = [side(-1), side(1).reverse()];
  const curve = ([, a, b, c]) => `Q${a} ${round((a[0] + b[0]) / 2)} ${round((a[1] + b[1]) / 2)}Q${b} ${c}`;
  return `M${up[0]}${curve(up)}A${widths[3]} ${widths[3]} 0 0 1 ${down[0]}${curve(down)}Z`;
};

const Nail = ({ from, to, width, narrow = 1 }) => {
  const half = width * 0.66;
  const length = width * 1.5;
  return (
    <path
      className="hand-nail"
      transform={`translate(${to[0]} ${to[1]}) rotate(${round(angle(from, to))}) translate(${narrow < 1 ? 3 : 0} ${width * 0.12}) scale(${narrow} 1)`}
      d={`M${-half} ${-length * 0.22}Q${-half} ${-length * 0.62} 0 ${-length * 0.62}T${half} ${-length * 0.22}L${half * 0.92} ${length * 0.3}Q${half * 0.8} ${length * 0.58} 0 ${length * 0.58}T${-half * 0.92} ${length * 0.3}Z`}
    />
  );
};

const Crease = ({ at, along, half, lines }) => (
  <g transform={`translate(${round(at[0])} ${round(at[1])}) rotate(${round(along)})`}>
    {lines.map((y) => <path key={y} d={`M${-half} ${y}Q0 ${y + (y < 0 ? -1.6 : 1.6)} ${half} ${y}`} />)}
  </g>
);

const Hand = ({ side, fingers, id }) => {
  const shapes = Object.entries(FINGERS).map(([name, finger]) => {
    const joints = jointsOf(finger, fingers[name]?.reach || [0, 0]);
    return { name, joints, widths: finger.widths, color: fingers[name]?.color, outline: outlineOf(joints, finger.widths) };
  });
  const outlines = [PALM, ...shapes.map(({ outline }) => outline)];
  return (
    <g mask={`url(#${id}-fade)`} transform={side === 'right' ? `translate(${RIGHT} 0) scale(-1 1)` : undefined}>
      {/* The line around all of them together: what the shapes on top leave of it */}
      {outlines.map((d) => <path key={d} className="hand-edge" d={d} />)}
      {outlines.map((d) => <path key={d} d={d} fill={`url(#${id}-skin)`} />)}
      {shapes.filter(({ color }) => color).map(({ name, joints: [knuckle, , , tip], outline, color }) => (
        <g key={name}>
          <linearGradient id={`${id}-${side}-${name}`} gradientUnits="userSpaceOnUse" x1={tip[0]} y1={tip[1]} x2={knuckle[0]} y2={knuckle[1]}>
            <stop offset="0.65" style={{ stopColor: color }} />
            <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
          </linearGradient>
          <path d={outline} fill={`url(#${id}-${side}-${name})`} />
          <path d={outline} fill={`url(#${id}-light)`} />
        </g>
      ))}
      <g className="hand-lines">
        {shapes.map(({ name, joints, widths }) => (
          <g key={name}>
            <path d={`M${joints[0][0] - 10} ${joints[0][1] + 5}q10 -11 20 0`} />
            <Crease at={joints[1]} along={angle(joints[0], joints[2])} half={round(widths[1] * 0.55)} lines={[-3.6, 0, 3.6]} />
            <Crease at={joints[2]} along={angle(joints[1], joints[3])} half={round(widths[2] * 0.62)} lines={[-1.7, 1.7]} />
          </g>
        ))}
        <Crease at={THUMB[0]} along={angle(THUMB[0], THUMB[1])} half={11} lines={[-1.7, 1.7]} />
      </g>
      {shapes.map(({ name, joints, widths }) => <Nail key={name} from={joints[2]} to={joints[3]} width={widths[3]} />)}
      <Nail from={THUMB[0]} to={THUMB[1]} width={THUMB[3]} narrow={0.72} />
    </g>
  );
};

/** The keys of a finger above its tip, row by row as on the keyboard. */
const capsOf = (side, [name, { rows, reach = [0, 0], color }]) => {
  const { to } = FINGERS[name];
  const tip = [to[0] + reach[0], to[1] + reach[1]];
  return rows.flatMap((labels, row) => {
    const widths = labels.map((label) => (label.length > 1 ? 24 + label.length * 9 : labels.length > 1 ? NARROW_CAP : CAP));
    const total = widths.reduce((sum, width) => sum + width + 3, -3);
    // More than two would cover the next finger's. The little finger has room on its other side.
    const outward = Math.max(total / 2 - 30, 0) * (labels.length > 2 ? 1 : 0);
    let x = (side === 'right' ? RIGHT - tip[0] + outward : tip[0] - outward) - total / 2;
    const y = tip[1] - 59 - 42 * (rows.length - 1 - row);
    return labels.map((label, i) => {
      const cap = { label, x, y, width: widths[i], color };
      x += widths[i] + 3;
      return cap;
    });
  });
};

/**
 * `fingers` is { left: { ring: { rows: [['W'], ['R']], reach: [x, y], color } }, right: {} }: the keys that a finger
 * presses, and how far its tip is from the home row. `x` counts toward the thumb and `y` toward the wrist.
 */
const Hands = ({ fingers, label }) => {
  const id = useId().replace(/:/g, '');
  const caps = ['left', 'right'].flatMap((side) => Object.entries(fingers[side]).flatMap((finger) => capsOf(side, finger)));
  const top = Math.min(66, ...caps.map(({ y }) => y - 4));
  return (
    <svg className="hands" viewBox={`40 ${top} ${RIGHT - 80} ${BOTTOM - top}`} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <defs>
        <linearGradient id={`${id}-skin`} gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="420">
          <stop offset="0" stopColor="#6A6F73" />
          <stop offset="0.55" stopColor="#4C5053" />
          <stop offset="1" stopColor="#3D4042" />
        </linearGradient>
        <linearGradient id={`${id}-light`} gradientUnits="userSpaceOnUse" x1="0" y1="90" x2="0" y2="200">
          <stop offset="0.2" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-wrist`} gradientUnits="userSpaceOnUse" x1="0" y1="360" x2="0" y2={BOTTOM}>
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-fade`} maskUnits="userSpaceOnUse" x="0" y="0" width={RIGHT} height={BOTTOM}>
          <rect width={RIGHT} height={BOTTOM} fill={`url(#${id}-wrist)`} />
        </mask>
      </defs>
      {['left', 'right'].map((side) => <Hand key={side} side={side} fingers={fingers[side]} id={id} />)}
      {caps.map((cap) => (
        <g key={`${cap.x} ${cap.y}`} className="hand-cap">
          <rect x={cap.x} y={cap.y} width={cap.width} height={CAP} rx="7" style={{ fill: cap.color }} />
          <text x={cap.x + cap.width / 2} y={cap.y + 27} fontSize={cap.label.length > 1 ? 19 : 25}>{cap.label}</text>
        </g>
      ))}
    </svg>
  );
};

export default Hands;
