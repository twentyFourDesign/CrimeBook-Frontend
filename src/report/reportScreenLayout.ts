import { useMemo } from "react";
import { useWindowDimensions } from "react-native";

/** Horizontal padding for report flows — keeps content off screen edges. */
export const REPORT_H_PAD = 20;

const GRID_GAP = 12;
const GRID_COLS = 3;

/**
 * Scroll content padding (SafeScreen handles the phone's bars) + exact crime-card width so 3 columns + gaps align.
 */
export function useReportScreenLayout() {
  const { width } = useWindowDimensions();

  return useMemo(() => {
    const innerWidth = width - REPORT_H_PAD * 2;
    const crimeCellWidth = Math.floor((innerWidth - GRID_GAP * (GRID_COLS - 1)) / GRID_COLS);

    return {
      scrollContentStyle: {
        paddingHorizontal: REPORT_H_PAD,
        paddingTop: 12,
        paddingBottom: 36,
      },
      crimeCellWidth: Math.max(crimeCellWidth, 96),
      gridGap: GRID_GAP,
    };
  }, [width]);
}
