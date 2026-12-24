// The picture on the first page: a cutaway of a shared flat, with a pink trumpet
// tree like the ones that line Bengaluru's streets. Light comes from the left.
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

const INK = '#2b2522';
const SKIN = ['#a8683f', '#c98a5b'];

const Window = ({ x, y, w = 74, h = 84 }) => (
  <G>
    <Rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={4} fill="#fff" />
    <Rect x={x} y={y} width={w} height={h} fill="#bfe3ee" />
    <Path d={`M${x} ${y + h}v-22q${w * 0.3} -20 ${w * 0.55} -4t${w * 0.45} 0v26Z`} fill="#8fc4a0" />
    <Path d={`M${x + w / 2} ${y}v${h}`} stroke="#fff" strokeWidth={4} />
    <Rect x={x - 9} y={y + h + 3} width={w + 18} height={6} rx={2} fill="#e9dfd0" />
  </G>
);

const Plant = ({ x, y, k = 1 }) => (
  <G transform={`translate(${x} ${y}) scale(${k})`}>
    <Path d="M0 -26C-4 -56 -26 -62 -32 -58C-30 -40 -14 -28 0 -26Z" fill="#3f8f5f" />
    <Path d="M0 -26C2 -66 20 -78 28 -76C32 -54 16 -32 0 -26Z" fill="#2f7a4e" />
    <Path d="M0 -26C-8 -60 -4 -84 4 -92C14 -76 10 -44 0 -26Z" fill="#57a874" />
    <Path d="M-17 -28H17L12 0H-12Z" fill="#c8643b" />
    <Path d="M5 -28H17L12 0H3Z" fill="#a94f2c" />
  </G>
);

const Lamp = ({ x, y, len }) => (
  <G>
    <Path d={`M${x} ${y}v${len}`} stroke={INK} strokeWidth={2} />
    <Path d={`M${x - 20} ${y + len + 18}q0 -20 20 -20t20 20Z`} fill="#c81f5f" />
    <Path d={`M${x - 20} ${y + len + 18}h40l26 62h-92Z`} fill="#fff" opacity={0.28} />
  </G>
);

export function HomeScene() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 680 540" preserveAspectRatio="xMidYMax meet" style={{ aspectRatio: 680 / 540, maxHeight: '100%' }} aria-hidden>
      <Defs>
        <ClipPath id="bed"><Rect x={112} y={112} width={196} height={186} /></ClipPath>
      </Defs>

      {/* sky and far buildings */}
      <Circle cx={96} cy={92} r={44} fill="#ffe08f" />
      <Path d="M0 540V330h58v-46h64v256ZM560 540V300h44v-40h52v280Z" fill="#f7ae1f" />
      <Path d="M16 352h12v16H16Zm26 0h12v16H42Zm-26 36h12v16H16Zm26 0h12v16H42ZM576 326h12v16h-12Zm28 0h12v16h-12Zm-28 36h12v16h-12Z" fill="#ffd772" />

      {/* roof: water tank, washing line */}
      <Rect x={134} y={48} width={62} height={44} rx={6} fill={INK} />
      <Rect x={134} y={48} width={20} height={44} rx={6} fill="#4a413c" />
      <Path d="M130 58h70M130 72h70" stroke="#5d534d" strokeWidth={3} />
      <Rect x={146} y={38} width={38} height={12} rx={4} fill={INK} />
      <Path d="M286 92V44M452 92V44" stroke={INK} strokeWidth={4} />
      <Path d="M286 50q84 16 166 0" stroke={INK} strokeWidth={2} fill="none" />
      <Path d="M308 54l26 3v32l-26 -2Z" fill="#fff" />
      <Path d="M346 58h34v26h-34Z" fill="#c81f5f" />
      <Path d="M394 57l30 -3v36l-30 1Z" fill="#7fd1c7" />

      {/* building shell */}
      <Rect x={86} y={90} width={468} height={16} rx={3} fill="#a5184d" />
      <Rect x={98} y={106} width={444} height={434} fill="#fffaf0" />
      <Rect x={530} y={106} width={12} height={434} fill="#ead9bd" />

      {/* rooms */}
      <Rect x={112} y={112} width={196} height={186} fill="#f9cfdc" />
      <Rect x={322} y={112} width={204} height={186} fill="#bfe5df" />
      <Rect x={112} y={318} width={196} height={204} fill="#ffe3a0" />
      <Rect x={322} y={318} width={204} height={204} fill="#cfd6ff" />
      <Path d="M112 284h196v14H112Z" fill="#d98f6a" />
      <Path d="M322 284h204v14H322Z" fill="#c9875f" />
      <Path d="M112 506h196v16H112Z" fill="#b9775a" />
      <Path d="M322 506h204v16H322Z" fill="#b06f53" />

      {/* bedroom: reading in bed */}
      <Window x={132} y={136} />
      <G clipPath="url(#bed)">
        <Path d="M296 206v78h-10v-78Z" fill="#8a4f33" />
        <Rect x={150} y={248} width={146} height={30} rx={6} fill="#fff" />
        <Path d="M150 276h146v8H150Z" fill="#8a4f33" />
        <Rect x={250} y={222} width={36} height={32} rx={10} fill="#ffe08f" />
        <Path d="M262 258c-4 -26 -30 -34 -44 -14l-6 16Z" fill="#2f7a4e" />
        <Path d="M150 254c0 -14 60 -16 78 -8l12 32H150Z" fill="#c81f5f" />
        <Path d="M150 264h84l6 14H150Z" fill="#a5184d" />
        <Circle cx={250} cy={216} r={17} fill={SKIN[0]} />
        <Path d="M236 208c2 -20 34 -20 34 4c4 16 2 30 -4 34c-6 -8 -4 -20 -8 -30c-8 2 -16 -2 -22 -8Z" fill={INK} />
        <Path d="M232 240L206 234" stroke={SKIN[0]} strokeWidth={9} strokeLinecap="round" />
        <Path d="M186 214l18 6v26l-18 -6ZM204 220l16 -8v26l-16 8Z" fill="#fff" />
        <Path d="M204 220l16 -8v26l-16 8Z" fill="#ffe08f" />
      </G>

      {/* desk: working from home */}
      <Lamp x={350} y={112} len={26} />
      <Rect x={446} y={132} width={62} height={46} rx={3} fill="#fff" />
      <Path d="M452 172l16 -20 12 12 8 -8 14 16Z" fill="#ffc23a" />
      <Path d="M396 226c4 -26 38 -26 42 0l4 40h-48Z" fill="#ffc23a" />
      <Path d="M420 207c14 2 18 10 18 20l4 39h-18Z" fill="#eda71c" />
      <Circle cx={414} cy={190} r={17} fill={SKIN[1]} />
      <Path d="M398 188c-4 -26 36 -28 34 -2c0 4 -2 8 -4 10c-2 -8 -6 -12 -10 -12c-8 2 -14 2 -20 4Z" fill={INK} />
      <Path d="M402 236L376 246" stroke={SKIN[1]} strokeWidth={9} strokeLinecap="round" />
      <Path d="M340 218h34l8 32h-34Z" fill="#4a413c" />
      <Rect x={332} y={250} width={118} height={8} rx={2} fill="#8a4f33" />
      <Path d="M340 258h7v26h-7ZM434 258h7v26h-7Z" fill="#6f3d27" />
      <Path d="M404 262h32v10h-12v12h-8v-12h-12Z" fill={INK} />
      <Plant x={492} y={284} k={0.8} />

      {/* kitchen */}
      <Rect x={124} y={334} width={74} height={42} rx={3} fill="#fff" />
      <Path d="M161 334v42" stroke="#ead9bd" strokeWidth={3} />
      <Path d="M210 366h84" stroke="#8a4f33" strokeWidth={6} />
      <Path d="M218 346h14v18h-14ZM238 340h16v24h-16Z" fill="#c81f5f" />
      <Path d="M260 350h20v14h-20Z" fill="#2f7a4e" />
      <Rect x={122} y={436} width={176} height={70} fill="#fff" />
      <Rect x={118} y={428} width={184} height={10} rx={2} fill="#5d534d" />
      <Path d="M180 438v68M240 438v68" stroke="#ead9bd" strokeWidth={3} />
      <Path d="M192 448h8M252 448h8M168 448h-8" stroke="#8a4f33" strokeWidth={4} strokeLinecap="round" />
      <Path d="M136 404h46v18q0 6 -6 6h-34q-6 0 -6 -6Z" fill="#c8643b" />
      <Path d="M164 404h18v18q0 6 -6 6h-12Z" fill="#a94f2c" />
      <Path d="M130 408h58" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <Path d="M150 394q-6 -8 0 -14t0 -14M168 394q-6 -8 0 -14" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M226 428q0 -14 22 -14t22 14Z" fill="#7fd1c7" />
      <Circle cx={240} cy={411} r={7} fill="#e2574c" />
      <Circle cx={254} cy={410} r={7} fill="#f08a3c" />

      {/* living room: sofa and a friendly dog */}
      <Window x={436} y={342} w={66} h={62} />
      <Lamp x={372} y={318} len={24} />
      <Rect x={336} y={436} width={128} height={44} rx={12} fill="#c81f5f" />
      <Rect x={328} y={456} width={144} height={38} rx={12} fill="#de3d7a" />
      <Path d="M340 494h8v12h-8ZM452 494h8v12h-8Z" fill={INK} />
      <Rect x={348} y={440} width={30} height={28} rx={6} fill="#ffc23a" />
      <Path d="M404 432c2 -20 36 -20 38 2l2 36h-42Z" fill="#7fd1c7" />
      <Path d="M402 462h46q10 0 10 10v30h-14v-24h-42Z" fill="#3b4a7a" />
      <Circle cx={422} cy={404} r={16} fill={SKIN[0]} />
      <Path d="M406 402c-2 -24 34 -24 33 0l-3 4c-4 -8 -8 -8 -14 -8c-6 2 -10 2 -16 4Z" fill={INK} />
      <Path d="M410 444L394 456" stroke={SKIN[0]} strokeWidth={8} strokeLinecap="round" />
      <Path d="M484 506c-6 -26 2 -40 16 -40l10 40Z" fill="#fff" />
      <Path d="M486 452l22 -4q8 14 2 22l-20 2q-10 -6 -4 -20Z" fill="#fff" />
      <Path d="M502 448q14 0 12 20q-10 0 -12 -20Z" fill="#c8643b" />
      <Circle cx={492} cy={460} r={2.4} fill={INK} />

      {/* pink trumpet tree and hedge */}
      <Path d="M584 540c4 -60 -2 -96 -10 -140l10 -4c4 24 6 34 10 44c2 -20 8 -34 18 -48l8 6c-16 28 -18 70 -14 142Z" fill="#7a4a35" />
      <Circle cx={568} cy={360} r={44} fill="#e2679a" />
      <Circle cx={618} cy={338} r={50} fill="#ea7fab" />
      <Circle cx={588} cy={312} r={42} fill="#f39cbf" />
      <Circle cx={622} cy={388} r={34} fill="#d5558a" />
      <G fill="#fbd0e0"><Circle cx={572} cy={300} r={6} /><Circle cx={600} cy={322} r={6} /><Circle cx={556} cy={346} r={5} /><Circle cx={626} cy={316} r={6} /><Circle cx={588} cy={372} r={5} /></G>
      <Path d="M20 540c-6 -40 24 -56 40 -40c10 -20 40 -14 40 12l4 28Z" fill="#2f7a4e" />
      <Path d="M20 540c-6 -40 24 -56 40 -40c-16 6 -20 20 -18 40Z" fill="#57a874" />
      <Ellipse cx={552} cy={536} rx={5} ry={3} fill="#f39cbf" /><Ellipse cx={632} cy={534} rx={5} ry={3} fill="#f39cbf" />
    </Svg>
  );
}
