// Shared meridian for the needles, branch fans and their decorations.
export function envelope(tree, heightFraction) {
  const depth = Math.max(0, 1 - heightFraction);
  // Open the shoulder and lower skirt while preserving a fine terminal shoot.
  const apex = Math.min(1, depth / .12);
  const lowerSkirt = 1 + .085 * Math.exp(-(((heightFraction - .16) / .09) ** 2));
  return tree.r * depth ** .77 * (.82 + .18 * apex * (2 - apex)) * lowerSkirt;
}

// Neighbouring shoots share a wind direction. Only a few exposed clusters
// lift at their ends; sheltered shoots keep their downward pitch.
export function boughProfile(tree, tier, azimuth, u) {
  const base = tier / 7;
  const phase = tier * 2.39996;
  const wind = .54 * Math.cos(2 * azimuth + phase)
             + .31 * Math.sin(3 * azimuth - phase * .74)
             + .15 * Math.cos(5 * azimuth + phase * 1.3);
  const exposed = Math.min(1, Math.max(0, (wind - .17) / .63));
  const tip = Math.max(0, (u - .69) / .31);
  const span = tree.h * (.16 - .035 * base);
  const sag = (.92 - .11 * wind) * (1 - u) ** 1.35 - .085 * u;
  const turn = .40 * exposed ** 1.6 * tip * tip;
  const stagger = .14 * Math.sin(azimuth * 2 + phase) + .065 * Math.sin(5 * azimuth - phase);
  const y = tree.y0 + base * tree.h + span * (sag + turn + stagger);
  const radius = envelope(tree, base) * (.57 + (.40 + .045 * wind) * u + .078 * exposed * tip);
  const tipDepth = Math.max(0, tree.y0 + tree.h - y);
  return {y, radius: Math.min(radius, tipDepth * .64)};
}
