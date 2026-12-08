'use client';
import { cloneElement } from 'react';
import RecorderDiagram from './diagrams/RecorderDiagram';
import ValveDiagram from './diagrams/ValveDiagram';
import SlideDiagram from './diagrams/SlideDiagram';
import FluteDiagram from './diagrams/FluteDiagram';
import ClarinetDiagram from './diagrams/ClarinetDiagram';
import SaxDiagram from './diagrams/SaxDiagram';

const DIAGRAM_MAP = {
  'recorder': 'recorder',
  'flute': 'flute',
  'clarinet': 'clarinet',
  'saxophone': 'saxophone',
  'bb-trumpet': 'valve',
  'french-horn': 'valve',
  'euphonium': 'valve',
  'bb-tuba': 'valve',
  'trombone': 'slide',
};

const COMPONENTS = {
  recorder: RecorderDiagram,
  flute: FluteDiagram,
  clarinet: ClarinetDiagram,
  saxophone: SaxDiagram,
  valve: ValveDiagram,
  slide: SlideDiagram,
};

// Accessible name (orchestrator decision 1, Release 4): the diagram files in ./diagrams are not edited. With a
// `label` the drawing is wrapped in an element with role="img" and that label (in words, no ♯/♭), and the SVG
// inside is aria-hidden. Without one the SVG itself is aria-hidden (a decorative copy of text shown nearby).
// The diagram components have no hooks, so they are called as functions and their root <svg> gets the
// attributes through cloneElement; the geometry is untouched. Every id maps to a component (valve by default).
export default function FingeringDiagram({ instrumentId, elements = [], size = 'md', blank = false, holeStyle, label }) {
  const Component = COMPONENTS[DIAGRAM_MAP[instrumentId] || 'valve'];
  const svg = cloneElement(Component({ elements, size, blank, holeStyle }), { 'aria-hidden': 'true', focusable: 'false' });
  if (!label) return svg;
  return <span role="img" aria-label={label} className="flex justify-center w-full">{svg}</span>;
}
