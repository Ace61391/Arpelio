'use client';
import RecorderDiagram from './diagrams/RecorderDiagram';
import FluteDiagram from './diagrams/FluteDiagram';
import ValveDiagram from './diagrams/ValveDiagram';
import SlideDiagram from './diagrams/SlideDiagram';

// Labeled reference diagrams — shows all keys in "open" state with names
// Uses exact geometry from locked templates, adds text labels

const LABEL_STYLE = {fontSize:'10px',fontFamily:'system-ui',fontWeight:600,fill:'#4f46b8'};
const SUB_STYLE = {fontSize:'8px',fontFamily:'system-ui',fontWeight:400,fill:'#888'};

function SaxReference() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="-40 0 540 759" style={{display:'block'}}>
      <style>{`.open{fill:none;stroke:#000;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.divider{stroke:#000;stroke-width:2.5;stroke-linecap:round}`}</style>

      {/* Geometry — exact from locked template (SaxDiagram.js). Front view. */}
      <ellipse className="open" cx="182" cy="50" rx="30" ry="15" transform="rotate(-20,182,50)"/>
      <ellipse className="open" cx="305" cy="80" rx="16" ry="40" transform="rotate(-15,305,80)"/>
      <path className="open" d="M106 97 C98 90 90 83 81 78 C82 90 87 99 88 111 C88 124 93 131 105 133 C117 134 119 148 121 156 C131 151 129 132 125 122 C121 113 114 104 106 97 Z"/>
      <circle className="open" cx="182" cy="121" r="33"/>
      <ellipse className="open" cx="350" cy="120" rx="16" ry="38" transform="rotate(-15,350,120)"/>
      <ellipse className="open" cx="305" cy="160" rx="16" ry="38" transform="rotate(-15,305,160)"/>
      <ellipse className="open" cx="231" cy="165" rx="20" ry="17"/>
      <circle className="open" cx="181" cy="210" r="33"/>
      <circle className="open" cx="181" cy="300" r="33"/>
      <rect className="open" x="70" y="282" width="30" height="53" rx="8"/>
      <ellipse className="open" cx="276" cy="319" rx="44" ry="14"/>
      <ellipse className="open" cx="253" cy="355" rx="20" ry="18"/>
      <ellipse className="open" cx="300" cy="355" rx="20" ry="18"/>
      <rect className="open" x="70" y="341" width="30" height="54" rx="8"/>
      <line className="divider" x1="148" y1="367" x2="214" y2="367"/>
      <ellipse className="open" cx="276" cy="395" rx="44" ry="14"/>
      <circle className="open" cx="182" cy="433" r="33"/>
      <rect className="open" x="70" y="405" width="30" height="54" rx="8"/>
      <circle className="open" cx="182" cy="525" r="33"/>
      <circle className="open" cx="181" cy="612" r="33"/>
      <ellipse className="open" cx="181" cy="679" rx="36" ry="14"/>
      <ellipse className="open" cx="182" cy="716" rx="35" ry="14"/>

      {/* Labels */}
      <text style={LABEL_STYLE} x="182" y="25" textAnchor="middle">Front F</text>
      <text style={LABEL_STYLE} x="74" y="112" textAnchor="end">Octave</text>
      <text style={SUB_STYLE} x="74" y="124" textAnchor="end">(thumb)</text>
      <text style={LABEL_STYLE} x="300" y="30" textAnchor="middle">Palm E♭</text>
      <text style={LABEL_STYLE} x="376" y="124" textAnchor="start">Palm D</text>
      <text style={LABEL_STYLE} x="332" y="214" textAnchor="middle">Palm F</text>
      <text style={LABEL_STYLE} x="256" y="170" textAnchor="start">Bis</text>
      <text style={LABEL_STYLE} x="182" y="125" textAnchor="middle">LH1</text>
      <text style={LABEL_STYLE} x="181" y="214" textAnchor="middle">LH2</text>
      <text style={LABEL_STYLE} x="181" y="304" textAnchor="middle">LH3</text>
      <text style={LABEL_STYLE} x="62" y="312" textAnchor="end">Side E</text>
      <text style={LABEL_STYLE} x="62" y="371" textAnchor="end">Side C</text>
      <text style={LABEL_STYLE} x="62" y="435" textAnchor="end">Side B♭</text>
      <text style={LABEL_STYLE} x="328" y="323" textAnchor="start">G♯</text>
      <text style={LABEL_STYLE} x="328" y="359" textAnchor="start">Low B | Low C♯</text>
      <text style={LABEL_STYLE} x="328" y="399" textAnchor="start">Low B♭</text>
      <text style={LABEL_STYLE} x="182" y="437" textAnchor="middle">RH1</text>
      <text style={LABEL_STYLE} x="182" y="529" textAnchor="middle">RH2</text>
      <text style={LABEL_STYLE} x="181" y="616" textAnchor="middle">RH3</text>
      <text style={LABEL_STYLE} x="181" y="660" textAnchor="middle">Low E♭</text>
      <text style={LABEL_STYLE} x="182" y="742" textAnchor="middle">Low C</text>
    </svg>
  );
}

function ClarinetReference() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="-30 0 470 858" style={{display:'block'}}>
      <style>{`.open{fill:none;stroke:#000;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.divider{stroke:#000;stroke-width:2.5;stroke-linecap:round}`}</style>

      {/* Geometry — exact from locked template (ClarinetDiagram.js). Front view. */}
      <ellipse className="open" cx="138.9563" cy="88.777634" rx="16.542416" ry="34.739075"/>
      <path className="open" d="m 70.213369,100.90874 c 7.007988,37.82959 -6.007326,69.66195 -13.417738,69.66195 -7.410412,0 -20.886381,-31.92061 -13.417738,-69.66195 7.613477,-38.473238 14.995574,-73.237706 13.417738,-69.66196 -0.745607,1.689721 6.488012,32.254834 13.417738,69.66196 z"/>
      <path className="open" d="m 214.3162,107.5257 c 5.36976,42.88798 -4.28371,54.15327 -14.15296,53.85476 -11.35531,-0.34346 -25.46154,-26.45575 -13.41774,-52.75193 16.64403,-36.340232 -20.53206,-77.027994 2.75707,-64.883034 7.51772,3.920387 20.93176,32.77598 24.81363,63.780204 z"/>
      <circle className="open" cx="139" cy="171.33162" r="29"/>
      <circle className="open" cx="57.102825" cy="215.55785" r="29"/>
      <circle className="open" cx="139" cy="262.52185" r="29"/>
      <ellipse className="open" cx="107.14288" cy="337.52231" rx="37.421284" ry="5.3115134" transform="matrix(0.97281585,-0.23158006,0.2324928,0.97259812,0,0)"/>
      <ellipse className="open" cx="68.299484" cy="381.76352" rx="16.358612" ry="8.8226223"/>
      <ellipse className="open" cx="68.682518" cy="405.8252" rx="16.358612" ry="8.8226223"/>
      <ellipse className="open" cx="67.823906" cy="430.47043" rx="16.358612" ry="8.8226223"/>
      <ellipse className="open" cx="68.137535" cy="456.42416" rx="16.358612" ry="8.8226223"/>
      <circle className="open" cx="139" cy="352.49612" r="29"/>
      <path className="open" d="m 222.03599,397.7532 c -0.50885,6.76479 -8.22061,15.4375 -30.32777,9.55785 -22.20588,-5.90592 -34.00426,-5.49744 -34.00386,-9.55785 4e-4,-4.0605 15.61206,-3.55447 34.00386,-7.35218 21.29214,-4.3966 30.80122,1.05788 30.32777,7.35218 z"/>
      <line className="divider" x1="110.3" y1="418.5" x2="167.3" y2="418.5"/>
      <circle className="open" cx="139" cy="483.79434" r="29"/>
      <ellipse className="open" cx="144.35934" cy="486.4281" rx="27.938303" ry="12.131105" transform="rotate(-13.08148)"/>
      <path className="open" d="m 219.09512,496.82391 c 0,27.71291 3.85909,58.93303 -5.14653,60.47173 -7.33399,1.25308 -7.03439,-30.41964 -21.32134,-56.79564 -13.19916,-24.36776 3.73021,-53.85476 12.86633,-53.85475 9.13612,1e-5 13.60154,22.46576 13.60154,50.17866 z"/>
      <path className="open" d="m 254.38561,506.56555 c -5.79475,20.04445 -19.09032,46.19122 -22.97558,48.15682 -6.97469,3.52857 -5.33034,-25.21499 -5.33034,-48.15682 0,-22.94183 2.6604,-41.90746 10.47687,-41.90745 7.81646,-10e-6 24.20051,19.86812 17.82905,41.90745 z"/>
      <ellipse className="open" cx="244.38393" cy="575.25623" rx="34.18766" ry="8.0874033" transform="rotate(13.538116)"/>
      <circle className="open" cx="139" cy="576" r="29"/>
      <circle className="open" cx="139" cy="664.85345" r="29"/>
      <ellipse className="open" cx="353.53809" cy="642.53223" rx="41.907455" ry="15.255784" transform="rotate(18.639353)"/>
      <ellipse className="open" cx="307.1553" cy="658.04291" rx="41.907455" ry="15.255784" transform="rotate(18.639353)"/>
      <ellipse className="open" cx="369.29614" cy="685.42151" rx="41.907455" ry="15.255784" transform="rotate(18.639353)"/>
      <ellipse className="open" cx="325.09189" cy="701.04523" rx="41.907455" ry="15.255784" transform="rotate(18.639353)"/>

      {/* Labels */}
      <text style={LABEL_STYLE} x="50" y="22" textAnchor="middle">Register key</text>
      <text style={LABEL_STYLE} x="57" y="260" textAnchor="middle">Thumb hole</text>
      <text style={LABEL_STYLE} x="139" y="44" textAnchor="middle">A key</text>
      <text style={LABEL_STYLE} x="224" y="100" textAnchor="start">Throat G♯</text>
      <text style={LABEL_STYLE} x="178" y="182" textAnchor="start">LH1</text>
      <text style={LABEL_STYLE} x="178" y="258" textAnchor="start">LH2</text>
      <text style={LABEL_STYLE} x="178" y="348" textAnchor="start">LH3</text>
      <text style={LABEL_STYLE} x="226" y="300" textAnchor="start">E♭/B♭ sliver</text>
      <text style={LABEL_STYLE} x="228" y="394" textAnchor="start">C♯/G♯</text>
      <text style={LABEL_STYLE} x="68" y="364" textAnchor="middle">Side keys</text>
      <text style={LABEL_STYLE} x="42" y="385" textAnchor="end">1</text>
      <text style={LABEL_STYLE} x="42" y="409" textAnchor="end">2</text>
      <text style={LABEL_STYLE} x="42" y="434" textAnchor="end">3</text>
      <text style={LABEL_STYLE} x="42" y="460" textAnchor="end">4</text>
      <text style={SUB_STYLE} x="4" y="474" textAnchor="start">(4 = side E♭/B♭)</text>
      <text style={LABEL_STYLE} x="286" y="437" textAnchor="start">F/C</text>
      <text style={LABEL_STYLE} x="204" y="574" textAnchor="middle">E/B</text>
      <text style={LABEL_STYLE} x="262" y="520" textAnchor="start">F♯/C♯</text>
      <text style={SUB_STYLE} x="286" y="449" textAnchor="start">(left pinky)</text>
      <text style={LABEL_STYLE} x="100" y="492" textAnchor="end">RH1</text>
      <text style={LABEL_STYLE} x="100" y="572" textAnchor="end">RH2</text>
      <text style={LABEL_STYLE} x="100" y="654" textAnchor="end">RH3</text>
      <text style={LABEL_STYLE} x="10" y="642" textAnchor="start">B/F♯ sliver</text>
      <text style={LABEL_STYLE} x="36" y="716" textAnchor="end">F♯/C♯</text>
      <text style={LABEL_STYLE} x="36" y="774" textAnchor="end">E/B</text>
      <text style={LABEL_STYLE} x="180" y="722" textAnchor="start">A♭/E♭</text>
      <text style={LABEL_STYLE} x="180" y="776" textAnchor="start">F/C</text>
      <text style={SUB_STYLE} x="180" y="734" textAnchor="start">(right pinky)</text>
    </svg>
  );
}

// Recorder, flute, valves and slide: the reference is the diagram itself with its labels switched on,
// so the reference can never drift from what the cards draw.
const RecorderReference = () => <div className="flex justify-center"><RecorderDiagram blank labels size="lg" /></div>;
const FluteReference = () => <FluteDiagram blank labels size="md" />;
const ValveReference = () => <div className="max-w-[300px] mx-auto"><ValveDiagram blank labels size="lg" /></div>;
const SlideReference = () => <div className="max-w-[440px] mx-auto"><SlideDiagram blank labels size="lg" /></div>;

// Accessible name of the reference drawing: what it shows, in words (the key names are inside the drawing).
const REFERENCE_LABEL = {
  recorder: 'Recorder key reference: the thumb hole and holes 1 to 7, labelled',
  flute: 'Flute key reference: every key, labelled',
  trombone: 'Trombone key reference: slide positions 1 to 7, labelled',
};
const referenceLabel = id => REFERENCE_LABEL[id] || 'Key reference: valves 1, 2 and 3, labelled';

const REFERENCE_MAP = {
  'recorder': RecorderReference,
  'flute': FluteReference,
  'clarinet': ClarinetReference,
  'saxophone': SaxReference,
  'bb-trumpet': ValveReference,
  'french-horn': ValveReference,
  'euphonium': ValveReference,
  'bb-tuba': ValveReference,
  'trombone': SlideReference,
};

export default function KeyReference({ instrumentId }) {
  const Component = REFERENCE_MAP[instrumentId];
  if (!Component) return null;

  return (
    <div className="border border-line rounded-card p-5 mb-8 bg-white">
      <h2 className="text-sm font-bold text-body mb-3 text-center">Key Reference</h2>
      <div className="max-w-lg mx-auto" role="img" aria-label={referenceLabel(instrumentId)}>
        <Component />
      </div>
    </div>
  );
}
