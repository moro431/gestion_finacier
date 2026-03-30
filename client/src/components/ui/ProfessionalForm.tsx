import type { ReactNode } from "react";

type ProfessionalFormModalTitleProps = {
  badge: string;
  title: string;
  description: string;
};

export const proInputClassName =
  "h-11 rounded-2xl border-slate-200 bg-slate-50/85 shadow-sm transition-all placeholder:text-slate-400 hover:!border-emerald-300 focus:!border-emerald-500";

export const proTextAreaClassName =
  "rounded-2xl border-slate-200 bg-slate-50/85 shadow-sm transition-all placeholder:text-slate-400 hover:!border-emerald-300 focus:!border-emerald-500";

export const proSelectClassName =
  "w-full [&_.ant-select-selector]:!min-h-[44px] [&_.ant-select-selector]:!rounded-2xl [&_.ant-select-selector]:!border-slate-200 [&_.ant-select-selector]:!bg-slate-50/85 [&_.ant-select-selector]:!px-4 [&_.ant-select-selector]:!py-1 [&_.ant-select-selector]:!shadow-sm [&_.ant-select-selection-wrap]:!items-center hover:[&_.ant-select-selector]:!border-emerald-300";

export const proDatePickerClassName =
  "h-11 rounded-2xl border-slate-200 bg-slate-50/85 shadow-sm transition-all hover:!border-emerald-300 [&_.ant-picker-input>input]:!text-sm";

export const ProfessionalFormModalTitle = ({
  badge,
  title,
  description,
}: ProfessionalFormModalTitleProps) => (
  <div className="space-y-2">
    <div className="inline-flex items-center rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
      {badge}
    </div>
    <div className="text-lg font-semibold text-slate-950">{title}</div>
    <p className="m-0 text-sm leading-6 text-slate-500">{description}</p>
  </div>
);

type ProfessionalFormSectionProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export const ProfessionalFormSection = ({
  title,
  description,
  children,
}: ProfessionalFormSectionProps) => (
  <div className="rounded-[24px] border border-slate-200 bg-slate-50/85 p-5 shadow-[0_12px_28px_rgba(15,23,42,0.04)]">
    <div className="mb-4">
      <div className="text-sm font-semibold text-slate-900">{title}</div>
      <div className="mt-1 text-xs leading-5 text-slate-500">{description}</div>
    </div>
    <div className="space-y-4">{children}</div>
  </div>
);

type ProfessionalFormNoticeProps = {
  tone?: "info" | "warning" | "success";
  children: ReactNode;
};

const noticeToneClass: Record<NonNullable<ProfessionalFormNoticeProps["tone"]>, string> = {
  info: "border-cyan-200 bg-cyan-50 text-cyan-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
};

export const ProfessionalFormNotice = ({
  tone = "info",
  children,
}: ProfessionalFormNoticeProps) => (
  <div
    className={`rounded-2xl border px-4 py-3 text-sm leading-6 ${noticeToneClass[tone]}`}
  >
    {children}
  </div>
);

type ProfessionalFormActionsProps = {
  children: ReactNode;
};

export const ProfessionalFormActions = ({ children }: ProfessionalFormActionsProps) => (
  <div className="rounded-[22px] border border-slate-200 bg-white p-3 shadow-sm">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
      {children}
    </div>
  </div>
);
