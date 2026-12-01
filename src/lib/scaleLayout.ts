export interface DepthMarkerInput {
  slot: string;
  position: number;
}

export interface DepthMarker extends DepthMarkerInput {
  percent: number;
  lane: number;
  align: 'left' | 'center' | 'right';
}

export interface DepthLayoutOptions {
  minGapPercent?: number;
  edgePercent?: number;
  maxLanes?: number;
}

export function percentForPosition(position: number, depth: number = 1_000_000_000): number {
  if (!Number.isFinite(position) || position <= 0) {
    return 0;
  }
  const exponent = Math.log10(Math.min(position, depth));
  return Math.max(0, Math.min(100, (exponent / 9) * 100));
}

export function layoutDepthMarkers(
  inputs: DepthMarkerInput[],
  options: DepthLayoutOptions = {},
): DepthMarker[] {
  const minGap = options.minGapPercent ?? 11;
  const edge = options.edgePercent ?? 12;
  const maxLanes = options.maxLanes ?? 5;

  const sorted = inputs
    .filter((item) => Number.isFinite(item.position) && item.position > 0)
    .map((item) => ({
      slot: item.slot,
      position: item.position,
      percent: percentForPosition(item.position),
    }))
    .sort((a, b) => a.percent - b.percent || a.position - b.position);

  const laneLast: number[] = [];
  const markers: DepthMarker[] = sorted.map((item) => {
    let lane = -1;
    for (let index = 0; index < laneLast.length; index += 1) {
      if (item.percent - laneLast[index] >= minGap) {
        lane = index;
        break;
      }
    }
    if (lane === -1) {
      if (laneLast.length < maxLanes) {
        lane = laneLast.length;
        laneLast.push(item.percent);
      } else {
        let smallest = 0;
        for (let index = 1; index < laneLast.length; index += 1) {
          if (laneLast[index] < laneLast[smallest]) {
            smallest = index;
          }
        }
        lane = smallest;
        laneLast[lane] = item.percent;
      }
    } else {
      laneLast[lane] = item.percent;
    }
    const align: DepthMarker['align'] =
      item.percent <= edge ? 'left' : item.percent >= 100 - edge ? 'right' : 'center';
    return { ...item, lane: lane, align: align };
  });

  return markers;
}

export function depthRulerHeight(laneCount: number): number {
  const lanes = Math.max(1, laneCount);
  return Math.max(196, 104 + (lanes - 1) * 28);
}
