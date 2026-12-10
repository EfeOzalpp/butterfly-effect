import type { ReactNode } from "react";
import CloseIcon from "../../../assets/svg/close/CloseIcon";
import styles from "../widgets.module.css";

// Desktop-only close row. CompactToolsPanel puts its close control in each
// compact header and only takes MultiButtonFooter from this folder.
// Close on the left, children (the bar graph / by question tabs) centred in
// the space after it.
interface CloseFooterProps {
  onClose: () => void;
  ariaLabel?: string;
  children?: ReactNode;
}

export function CloseFooter({ onClose, ariaLabel = "Close widgets", children }: CloseFooterProps) {
  return (
    <div className={styles.closeFooter}>
      <button
        type="button"
        className="ui-icon-nav-button"
        aria-label={ariaLabel}
        onClick={onClose}
      >
        <CloseIcon className="ui-close svg-sm" />
      </button>
      {children}
    </div>
  );
}

export default CloseFooter;
