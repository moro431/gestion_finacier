import { type ReactNode } from "react";
import { Button, Card, Col, Modal, Row, Space, Typography } from "antd";

const { Title, Text } = Typography;

export const surfaceCardClass =
  "overflow-hidden rounded-[24px] border-0 shadow-[0_16px_40px_rgba(15,23,42,0.07)]";

export const tableClassName =
  "[&_.ant-table]:bg-transparent [&_.ant-table-container]:!border-0 [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-slate-200 [&_.ant-table-thead>tr>th]:!bg-slate-100/80 [&_.ant-table-thead>tr>th]:!py-2 [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-[0.18em] [&_.ant-table-tbody>tr>td]:!border-slate-100 [&_.ant-table-tbody>tr>td]:!py-2";

export const whiteButtonClass =
  "rounded-full border-slate-200 bg-white text-slate-700 shadow-sm hover:!border-emerald-300 hover:!text-emerald-700";

export const gradientActionButtonClass =
  "rounded-full border-0 bg-gradient-to-r from-emerald-500 via-emerald-600 to-cyan-600 shadow-[0_16px_32px_rgba(5,150,105,0.28)]";

export const miningModalClassName =
  "[&_.ant-modal-content]:overflow-hidden [&_.ant-modal-content]:rounded-[28px] [&_.ant-modal-content]:border [&_.ant-modal-content]:border-slate-200 [&_.ant-modal-content]:shadow-[0_24px_80px_rgba(15,23,42,0.18)] [&_.ant-modal-header]:mb-0 [&_.ant-modal-header]:border-b [&_.ant-modal-header]:border-slate-100 [&_.ant-modal-header]:bg-transparent [&_.ant-modal-header]:px-6 [&_.ant-modal-header]:pb-4 [&_.ant-modal-header]:pt-6 [&_.ant-modal-body]:px-6 [&_.ant-modal-body]:pb-6 [&_.ant-modal-body]:pt-5";

export const MiningMetricCard = ({
  title,
  value,
  helper,
  icon,
  accentClass,
  backgroundClass,
}: {
  title: string;
  value: string;
  helper: string;
  icon: ReactNode;
  accentClass: string;
  backgroundClass: string;
}) => (
  <Card className={surfaceCardClass} bodyStyle={{ padding: 12 }} bordered={false}>
    <div className={`h-full rounded-[22px] border border-slate-200 px-3 py-3 ${backgroundClass}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Text className="!text-[11px] !font-semibold !uppercase !tracking-[0.16em] !text-slate-500">
            {title}
          </Text>
          <div className="mt-1 text-[24px] font-extrabold leading-none text-slate-900 lg:text-[26px]">
            {value}
          </div>
          <Text className="!mt-1 !block !text-[12px] !text-slate-500">{helper}</Text>
        </div>
        <div
          className={`grid h-10 w-10 place-items-center rounded-xl text-base shadow-sm ${accentClass}`}
        >
          {icon}
        </div>
      </div>
    </div>
  </Card>
);

export const MiningHeroCard = ({
  badges,
  title,
  description,
  actions,
}: {
  badges?: ReactNode;
  title: string;
  description: string;
  actions?: ReactNode;
}) => (
  <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-900 px-4 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)] lg:px-5 lg:py-4">
    <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
    <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />

    <Row gutter={[10, 10]} align="middle">
      <Col xs={24} xl={actions ? 15 : 24}>
        <Space direction="vertical" size={6} style={{ width: "100%" }}>
          {badges}
          <div>
            <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
              {title}
            </Title>
            <Text style={{ color: "rgba(226,232,240,0.88)", fontSize: 14 }}>{description}</Text>
          </div>
        </Space>
      </Col>

      {actions ? <Col xs={24} xl={9}>{actions}</Col> : null}
    </Row>
  </div>
);

export const MiningWorkspaceCard = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) => (
  <Card className={surfaceCardClass} bodyStyle={{ padding: 16 }}>
    <Space direction="vertical" size={8} style={{ width: "100%" }}>
      <div>
        <Title level={5} style={{ margin: 0 }}>
          {title}
        </Title>
        <Text type="secondary" className="!text-[12px]">
          {subtitle}
        </Text>
      </div>
      {children}
    </Space>
  </Card>
);

export const MiningEntityTableCard = ({
  searchSlot,
  actionSlot,
  children,
}: {
  searchSlot: ReactNode;
  actionSlot: ReactNode;
  children: ReactNode;
}) => (
  <Card className={surfaceCardClass} bodyStyle={{ padding: 16 }}>
    <Space direction="vertical" size={8} style={{ width: "100%" }}>
      <Row justify="space-between" align="middle" gutter={[8, 8]}>
        <Col flex="auto">{searchSlot}</Col>
        <Col>{actionSlot}</Col>
      </Row>
      {children}
    </Space>
  </Card>
);

export const MiningModalFrame = ({
  open,
  title,
  subtitle,
  onCancel,
  children,
  width = 720,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onCancel: () => void;
  children: ReactNode;
  width?: number;
}) => (
  <Modal
    open={open}
    title={
      <div className="space-y-1 pr-8">
        <Text className="!text-[12px] !font-semibold !uppercase !tracking-[0.18em] !text-slate-500">
          Production
        </Text>
        <div className="text-[22px] font-semibold leading-tight text-slate-900">{title}</div>
        {subtitle ? <Text className="!text-slate-500">{subtitle}</Text> : null}
      </div>
    }
    onCancel={onCancel}
    footer={null}
    destroyOnClose
    centered
    width={width}
    className={miningModalClassName}
  >
    {children}
  </Modal>
);

export const MiningModalActions = ({
  onCancel,
  loading,
  submitLabel,
}: {
  onCancel: () => void;
  loading?: boolean;
  submitLabel: string;
}) => (
  <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
    <Button onClick={onCancel} className={whiteButtonClass}>
      Annuler
    </Button>
    <Button type="primary" htmlType="submit" loading={loading} className={gradientActionButtonClass}>
      {submitLabel}
    </Button>
  </div>
);
