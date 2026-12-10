import { useId, useMemo } from "react";

import visualizationSvg from "./visualization.svg?raw";
import { prepareRawSvgMarkup, RAW_SVG_WRAPPER_STYLE } from "../shared/rawSvg";

interface VisualizationIconProps {
  className?: string;
}

export default function VisualizationIcon({ className = "ui-icon svg-md" }: VisualizationIconProps) {
  const iconId = useId().replace(/:/g, "");

  const markup = useMemo(() => {
    return prepareRawSvgMarkup(visualizationSvg, `visualization-${iconId}`, className);
  }, [className, iconId]);

  return (
    <span
      aria-hidden="true"
      style={RAW_SVG_WRAPPER_STYLE}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
