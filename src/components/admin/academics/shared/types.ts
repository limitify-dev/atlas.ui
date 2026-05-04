import type { ReactNode } from "react";

export type AcademicsTone = "indigo" | "peach" | "mint" | "rose";

export type AcademicsStatusTone =
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "neutral";

export type AcademicsTableColumn<T> = {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => ReactNode;
};

export type AcademicsFilterOption = {
  label: string;
  value: string;
};
