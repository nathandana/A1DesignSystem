import type { ReactNode } from "react";
import { Grid } from "./ui";

export function StylistSplit({ children }: { children: ReactNode }) {
  return (
    <Grid
      className="stylist-split-layout"
      columns={{ xs: 1, md: 2 }}
      alignItems="start"
      gap={24}
    >
      {children}
    </Grid>
  );
}
