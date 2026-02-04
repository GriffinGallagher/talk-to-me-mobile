import React from "react";
import { View } from "react-native";
import Svg, { Text as SvgText } from "react-native-svg";

const VIEWBOX_WIDTH = 100;
const VIEWBOX_HEIGHT = 120;

type LetterGraphicProps = {
  letter: string;
  width: number;
  height: number;
  color: string;
};

/**
 * Renders a single letter as an SVG graphic (no platform Text).
 * Use for loading animations where each letter is an independent graphic.
 */
export function LetterGraphic({ letter, width, height, color }: LetterGraphicProps) {
  const x = VIEWBOX_WIDTH / 2;
  const y = VIEWBOX_HEIGHT * 0.78;
  const fontSize = 85;

  return (
    <View style={{ width, height }}>
      <Svg
        width={width}
        height={height}
        viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
      >
        <SvgText
          x={x}
          y={y}
          textAnchor="middle"
          fontSize={fontSize}
          fontWeight="900"
          fill={color}
        >
          {letter}
        </SvgText>
      </Svg>
    </View>
  );
}
