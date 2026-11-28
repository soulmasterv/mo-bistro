import styles from "./loading-skeleton.module.css";

/** CSS-only placeholders: never replace a loaded queue during background refresh. */
export default function LoadingSkeleton({
  kind = "panel",
  label = "Loading content",
}: {
  kind?: "queue" | "booking" | "panel" | "qr";
  label?: string;
}) {
  return (
    <div className={`${styles.root} ${styles[kind]}`} role="status" aria-busy="true">
      <span className={styles.srOnly}>{label}</span>
      <div aria-hidden="true">
        {kind === "qr" ? <div className={styles.qrBlock} /> :
          Array.from({ length: 3 }, (_, index) => (
            <div className={styles.row} key={index}>
              <div className={styles.identity}>
                <span className={`${styles.block} ${styles.name}`} />
                <span className={`${styles.block} ${styles.detail}`} />
              </div>
              <span className={`${styles.block} ${styles.fact}`} />
              <span className={`${styles.block} ${styles.fact}`} />
              <span className={`${styles.block} ${styles.fact}`} />
              <span className={`${styles.block} ${styles.pill}`} />
              <span className={`${styles.block} ${styles.action}`} />
            </div>
          ))}
      </div>
    </div>
  );
}
