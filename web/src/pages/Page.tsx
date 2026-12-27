import { cx } from '@emotion/css';
import { ReactNode } from 'react';
import { Styles } from '../incidents/styles';

export const Page = ({ title, styles, children }: { title: string; styles: Styles; children: ReactNode }) => (
  <div>
    <div className={styles.bar}>
      <h1 style={{ fontSize: 16 }}>{title}</h1>
    </div>
    <div className={styles.body}>{children}</div>
  </div>
);

export const Group = ({ title, styles, children }: { title: string; styles: Styles; children: ReactNode }) => (
  <section className={cx(styles.group, styles.wide)} aria-label={title}>
    <h2>{title}</h2>
    <div className={styles.card}>{children}</div>
  </section>
);
