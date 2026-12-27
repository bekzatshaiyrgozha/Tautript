import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

/**
 * Line icons for rental gear, drawn for TauTrip (24×24 grid, rounded strokes),
 * so every item reads at a glance: tent, sleeping bag, mat, poles, skis…
 */
const PATHS: Record<string, string[]> = {
  tent2: ['M2.5 20h19', 'M4 20 12 5l8 15', 'M12 5v1.5', 'M9.6 20 12 14.5l2.4 5.5'],
  tent: ['M2.5 20h19', 'M4 20 12 5l8 15', 'M9.6 20 12 14.5l2.4 5.5'],
  sleepingBag: ['M12 2.5c3.5 0 6 2.6 6 6.2V18a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V8.7C6 5.1 8.5 2.5 12 2.5Z', 'M9 8.2a3 2.4 0 0 1 6 0a3 2.4 0 0 1-6 0Z', 'M12 12v6.5', 'M6.2 14.5h3.3', 'M14.5 14.5h3.3'],
  mat: ['M6.5 7H18a3 5 0 0 1 0 10H6.5', 'M18 7v10'],
  combo2: ['M2 20h12', 'M3 20 8 10.5l5 9.5', 'M7 20l1-2.4L9 20', 'M17 8h2.5a1.5 1.5 0 0 1 1.5 1.5V19a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V9.5A1.5 1.5 0 0 1 16.5 8Z', 'M15 12h6'],
  trekkingPoles: ['M8 3.5 10.5 21', 'M16 3.5 13.5 21', 'M7.2 3.5h1.8', 'M15 3.5h1.8', 'M8.6 8 9.3 8', 'M15.4 8 14.7 8', 'M9.4 18.5h2.2', 'M12.4 18.5h2.2'],
  poles: ['M8 3.5 10.5 21', 'M16 3.5 13.5 21', 'M9.4 18.5h2.2', 'M12.4 18.5h2.2'],
  microspikes: ['M6 14V7.5h5l2.5 6.5', 'M4 14h12.5l3.5 2v2H4Z', 'M6 18v2.5', 'M10 18v2.5', 'M14 18v2.5', 'M18 18v2.5'],
  crampons: ['M6 14V7.5h5l2.5 6.5', 'M4 14h12.5l3.5 2v2H4Z', 'M6 18v2.5', 'M10 18v2.5', 'M14 18v2.5', 'M18 18v2.5'],
  gaiters: ['M8.5 3h6v9.5l4 4.5v3.5h-10Z', 'M8.5 7.5h6', 'M8.5 11.5h6', 'M12.5 17h6'],
  skiSet: ['M3.5 18.5 16.5 3.5', 'M7.5 20.5 20.5 5.5', 'M16.5 3.5l1.6.6', 'M20.5 5.5l.4 1.7', 'M8.5 11.6l2 1.7', 'M10.6 14.1l2 1.7'],
  skiFullKit: ['M3.5 18.5 16.5 3.5', 'M7.5 20.5 20.5 5.5', 'M16.5 3.5l1.6.6', 'M20.5 5.5l.4 1.7', 'M8.5 11.6l2 1.7', 'M10.6 14.1l2 1.7'],
  skis: ['M3.5 18.5 16.5 3.5', 'M7.5 20.5 20.5 5.5', 'M16.5 3.5l1.6.6', 'M20.5 5.5l.4 1.7'],
  skiPants: ['M7 3h10l1.2 18h-4.4L12 10.5 10.2 21H5.8Z', 'M7 6.5h10'],
  helmet: ['M4 15.5a8 8 0 0 1 16 0V18H4Z', 'M4 18h9.5', 'M12 7.5c2.2.6 3.9 2.4 4.4 4.7'],
  goggles: ['M3.5 9h17v5.5a2.5 2.5 0 0 1-2.5 2.5h-3.6L12 15.2 9.6 17H6a2.5 2.5 0 0 1-2.5-2.5Z', 'M3.5 11H2', 'M20.5 11H22'],
  gloves: ['M9 21v-3.2c-2.3-1.2-4-3.8-4-6.8V8a1.8 1.8 0 0 1 3.6 0v2V5.3a1.8 1.8 0 0 1 3.6 0V4.8a1.8 1.8 0 0 1 3.6 0V13c0 2.3-1.1 4-2.8 4.8V21Z', 'M9 18h6.8'],
  skates: ['M6.5 4h5v6l6.5 2.8a1.5 1.5 0 0 1 .9 1.4V16H6.5Z', 'M4 20.5h16', 'M8.5 16v4.5', 'M16.5 16v4.5', 'M11.5 7h-2', 'M11.5 9.5h-2'],
  backpack: ['M7 8a5 5 0 0 1 10 0v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2Z', 'M9.5 3.5h5', 'M7 13h10', 'M10 13v2.5h4V13'],
  headlamp: ['M4 12a8 4 0 0 1 16 0', 'M9 9.5h6v5H9Z', 'M15 12h4', 'M17 9.5l3-1.5', 'M17 14.5l3 1.5'],
  gasBurner: ['M5 20h14', 'M8 20l1.5-5h5L16 20', 'M12 3c1.8 2.2 3 3.8 3 5.6A3 3 0 0 1 9 8.6C9 7 10.2 5.4 12 3Z'],
  burner: ['M5 20h14', 'M8 20l1.5-5h5L16 20', 'M12 3c1.8 2.2 3 3.8 3 5.6A3 3 0 0 1 9 8.6C9 7 10.2 5.4 12 3Z'],
};

/** Extra round shapes some icons need (mat roll, burner flame base…). */
function Extras({ name, color }: { name: string; color: string }) {
  if (name === 'mat')
    return (
      <>
        <Ellipse cx="6.5" cy="12" rx="3" ry="5" stroke={color} strokeWidth={1.9} fill="none" />
        <Circle cx="6.5" cy="12" r="1.3" stroke={color} strokeWidth={1.6} fill="none" />
      </>
    );
  if (name === 'goggles') return <Circle cx="12" cy="12.2" r="0.01" stroke={color} strokeWidth={0} />;
  return null;
}

export function hasGearIcon(name: string) {
  return name in PATHS;
}

export function GearIcon({ name, size = 24, color = '#FFFFFF' }: { name: string; size?: number; color?: string }) {
  const paths = PATHS[name] ?? PATHS.backpack;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {paths.map((d, i) => (
        <Path key={i} d={d} stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ))}
      <Extras name={name} color={color} />
    </Svg>
  );
}
