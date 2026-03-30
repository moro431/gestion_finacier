import { type ReactNode, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Progress,
  Row,
  Space,
  Tag,
  Typography,
} from "antd";
import { Column, Pie } from "@ant-design/charts";
import {
  ApartmentOutlined,
  ArrowRightOutlined,
  BankOutlined,
  ClusterOutlined,
  CreditCardOutlined,
  DollarCircleOutlined,
  FundProjectionScreenOutlined,
  ProfileOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import {
  DashboardPilotageResponse,
  DashboardReceivableItem,
  DashboardSiteItem,
  useGetPilotageDashboardQuery,
} from "../../redux/slices/dashboardSlice";

const { Title, Text } = Typography;

const DASHBOARD_CACHE_KEY = "dashboard:pilotage-cache:v3";

const currency = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactCurrency = new Intl.NumberFormat("fr-FR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const compactNumber = new Intl.NumberFormat("fr-FR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const pageBackground =
  "radial-gradient(circle at top left, rgba(16,185,129,0.12), transparent 26%), radial-gradient(circle at bottom right, rgba(37,99,235,0.12), transparent 20%), linear-gradient(180deg, #f8fafc 0%, #eef3f7 100%)";

const COLORS = {
  ink: "#0f172a",
  slate: "#1e293b",
  muted: "#64748b",
  border: "#dbe5f0",
  panel: "#ffffff",
  blue: "#2563eb",
  green: "#16a34a",
  amber: "#d97706",
  red: "#dc2626",
  teal: "#0f766e",
};

const readCachedDashboard = (): DashboardPilotageResponse | null => {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(DASHBOARD_CACHE_KEY);
    return raw ? (JSON.parse(raw) as DashboardPilotageResponse) : null;
  } catch (_error) {
    return null;
  }
};

const writeCachedDashboard = (data: DashboardPilotageResponse) => {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(DASHBOARD_CACHE_KEY, JSON.stringify(data));
  } catch (_error) {
    // Ignore cache errors silently.
  }
};

const formatMoney = (value?: number | string | null) =>
  `${currency.format(Number(value || 0))} UM`;

const formatCompactMoney = (value?: number | string | null) =>
  `${compactCurrency.format(Number(value || 0))} UM`;

const formatCompactValue = (value?: number | string | null, suffix = "") =>
  `${compactNumber.format(Number(value || 0))}${suffix ? ` ${suffix}` : ""}`;

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const cardStyle = {
  borderRadius: 24,
  border: `1px solid ${COLORS.border}`,
  boxShadow: "0 18px 48px rgba(15, 23, 42, 0.06)",
};

const heroStyle = {
  ...cardStyle,
  border: "none",
  background: "linear-gradient(135deg, #020617 0%, #0f172a 48%, #0f766e 100%)",
  boxShadow: "0 22px 54px rgba(15, 23, 42, 0.18)",
  overflow: "hidden" as const,
};

const resolveAlertType = (level?: string): "success" | "info" | "warning" | "error" => {
  if (level === "warning") return "warning";
  if (level === "success") return "success";
  if (level === "error") return "error";
  return "info";
};

const clampUnit = (value: number) => Math.min(1, Math.max(0, value));

const resolveHealthState = (score: number) => {
  if (score >= 80) {
    return { label: "Bonne", color: COLORS.green };
  }

  if (score >= 60) {
    return { label: "Stable", color: COLORS.amber };
  }

  return { label: "A renforcer", color: COLORS.red };
};

const MetricCard = ({
  title,
  value,
  helper,
  accent,
  icon,
}: {
  title: string;
  value: string;
  helper: string;
  accent: string;
  icon: ReactNode;
}) => (
  <Card bordered={false} bodyStyle={{ padding: 20 }} style={cardStyle}>
    <Space direction="vertical" size={14} style={{ width: "100%" }}>
      <Row justify="space-between" align="middle" wrap={false}>
        <Text style={{ color: COLORS.muted, fontSize: 13, fontWeight: 700 }}>{title}</Text>
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 16,
            display: "grid",
            placeItems: "center",
            background: `${accent}16`,
            color: accent,
            fontSize: 20,
          }}
        >
          {icon}
        </div>
      </Row>

      <div
        style={{
          fontSize: 28,
          lineHeight: 1.05,
          fontWeight: 800,
          color: COLORS.ink,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {value}
      </div>

      <Text style={{ color: COLORS.muted, fontSize: 13 }}>{helper}</Text>
    </Space>
  </Card>
);

const SectionCard = ({
  title,
  subtitle,
  extra,
  children,
}: {
  title: string;
  subtitle: string;
  extra?: ReactNode;
  children: ReactNode;
}) => (
  <Card style={cardStyle} bodyStyle={{ padding: 24, height: "100%" }}>
    <Space direction="vertical" size={18} style={{ width: "100%" }}>
      <Row justify="space-between" align="middle" gutter={[12, 12]}>
        <Col flex="auto">
          <Space direction="vertical" size={2}>
            <Title level={4} style={{ margin: 0, color: COLORS.ink }}>
              {title}
            </Title>
            <Text style={{ color: COLORS.muted }}>{subtitle}</Text>
          </Space>
        </Col>
        {extra ? <Col>{extra}</Col> : null}
      </Row>
      {children}
    </Space>
  </Card>
);

const ListRow = ({
  title,
  subtitle,
  value,
  extra,
}: {
  title: string;
  subtitle?: string | null;
  value: string;
  extra?: ReactNode;
}) => (
  <div
    style={{
      borderRadius: 18,
      border: `1px solid ${COLORS.border}`,
      background: "#ffffff",
      padding: 14,
    }}
  >
    <Row justify="space-between" align="middle" gutter={[12, 12]}>
      <Col flex="auto" style={{ minWidth: 0 }}>
        <Space direction="vertical" size={2} style={{ width: "100%" }}>
          <Text strong style={{ color: COLORS.ink }}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={{ color: COLORS.muted, fontSize: 12 }}>{subtitle}</Text>
          ) : null}
        </Space>
      </Col>
      <Col>
        <Space direction="vertical" size={2} align="end">
          <Text strong style={{ color: COLORS.slate }}>
            {value}
          </Text>
          {extra}
        </Space>
      </Col>
    </Row>
  </div>
);

const HealthWheel = ({
  title,
  score,
  helper,
}: {
  title: string;
  score: number;
  helper: string;
}) => (
  <Card
    bordered={false}
    bodyStyle={{ padding: 18 }}
    style={{
      borderRadius: 22,
      height: "100%",
      background: "rgba(255,255,255,0.08)",
      border: "1px solid rgba(255,255,255,0.08)",
    }}
  >
    <Row align="middle" gutter={14} wrap={false}>
      <Col>
        <Progress
          type="dashboard"
          percent={score}
          width={108}
          strokeColor={resolveHealthState(score).color}
          trailColor="rgba(255,255,255,0.14)"
          strokeWidth={10}
          format={(percent) => (
            <span style={{ color: "#f8fafc", fontSize: 18, fontWeight: 800 }}>
              {percent}
            </span>
          )}
        />
      </Col>
      <Col flex="auto">
        <Space direction="vertical" size={5} style={{ width: "100%" }}>
          <Text style={{ color: "rgba(226,232,240,0.72)", fontSize: 12, fontWeight: 700 }}>
            {title}
          </Text>
          <Text strong style={{ color: "#f8fafc", fontSize: 18 }}>
            {resolveHealthState(score).label}
          </Text>
          <Text style={{ color: "rgba(226,232,240,0.78)", fontSize: 12, lineHeight: 1.5 }}>
            {helper}
          </Text>
        </Space>
      </Col>
    </Row>
  </Card>
);

const quickLinks = [
  {
    title: "Production",
    path: "/operations/production",
    accent: COLORS.blue,
    icon: <ClusterOutlined />,
  },
  {
    title: "Besoins",
    path: "/finance/besoins",
    accent: COLORS.amber,
    icon: <ProfileOutlined />,
  },
  {
    title: "Salaires",
    path: "/finance/salaires",
    accent: COLORS.green,
    icon: <DollarCircleOutlined />,
  },
  {
    title: "Caisses",
    path: "/finance/caisses",
    accent: COLORS.green,
    icon: <WalletOutlined />,
  },
  {
    title: "Banques",
    path: "/finance/banques",
    accent: COLORS.blue,
    icon: <BankOutlined />,
  },
  {
    title: "Comptes",
    path: "/finance/comptes",
    accent: COLORS.teal,
    icon: <CreditCardOutlined />,
  },
  {
    title: "Chèques",
    path: "/finance/cheques",
    accent: COLORS.amber,
    icon: <SafetyCertificateOutlined />,
  },
  {
    title: "Investisseurs",
    path: "/finance/investisseurs",
    accent: COLORS.red,
    icon: <FundProjectionScreenOutlined />,
  },
  {
    title: "Employés",
    path: "/finance/demandeurs",
    accent: COLORS.slate,
    icon: <TeamOutlined />,
  },
  {
    title: "Utilisateurs",
    path: "/users",
    accent: COLORS.slate,
    icon: <UserOutlined />,
  },
];

const QuickLinkPill = ({
  title,
  accent,
  icon,
  onClick,
}: {
  title: string;
  accent: string;
  icon: ReactNode;
  onClick: () => void;
}) => (
  <Button
    onClick={onClick}
    style={{
      height: 46,
      borderRadius: 999,
      border: `1px solid ${accent}2f`,
      background: `${accent}10`,
      color: COLORS.ink,
      paddingInline: 14,
      boxShadow: "0 8px 18px rgba(15, 23, 42, 0.05)",
    }}
  >
    <Space size={10}>
      <span
        style={{
          width: 26,
          height: 26,
          borderRadius: 999,
          display: "grid",
          placeItems: "center",
          background: `${accent}1c`,
          color: accent,
          fontSize: 14,
        }}
      >
        {icon}
      </span>
      <span style={{ fontSize: 13, fontWeight: 700 }}>{title}</span>
      <ArrowRightOutlined style={{ color: accent, fontSize: 12 }} />
    </Space>
  </Button>
);

const EmptySection = ({ description }: { description: string }) => (
  <div style={{ minHeight: 220, display: "grid", placeItems: "center" }}>
    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={description} />
  </div>
);

const DashboardLoading = () => (
  <div style={{ minHeight: "100%", padding: 24, background: pageBackground }}>
    <Card style={heroStyle} bodyStyle={{ padding: 28 }}>
      <div style={{ minHeight: 180 }} />
    </Card>
  </div>
);

const receivableSubtitle = (item: DashboardReceivableItem) =>
  `${item.clientNom}${item.siteNom ? ` • ${item.siteNom}` : ""}${item.dateVente ? ` • ${formatDate(item.dateVente)}` : ""}`;

const siteSubtitle = (site: DashboardSiteItem) =>
  `${site.locationsCount} lieu(x) • ${site.openLotsCount} lot(s) ouvert(s)${
    site.responsable ? ` • Resp. ${site.responsable}` : ""
  }`;

export const DashboardPage = () => {
  const navigate = useNavigate();
  const [cachedData, setCachedData] = useState<DashboardPilotageResponse | null>(() =>
    readCachedDashboard()
  );

  const { data, isFetching, isLoading, error, refetch } = useGetPilotageDashboardQuery(undefined, {
    refetchOnFocus: true,
    refetchOnMountOrArgChange: 90,
  });

  useEffect(() => {
    if (data) {
      setCachedData(data);
      writeCachedDashboard(data);
    }
  }, [data]);

  const dashboardData = data ?? cachedData;

  const snapshot = dashboardData?.snapshot;
  const finance = dashboardData?.finance;
  const operations = dashboardData?.operations;
  const trends = dashboardData?.trends;
  const alerts = dashboardData?.alerts ?? [];

  const financeChartData = useMemo(
    () =>
      (trends?.monthlyTimeline ?? []).flatMap((month) => [
        { month: month.shortLabel, type: "Dépenses", value: month.expenses },
        { month: month.shortLabel, type: "Encaissements", value: month.encaissements },
        { month: month.shortLabel, type: "Alimentations", value: month.alimentations },
      ]),
    [trends]
  );

  const operationsChartData = useMemo(
    () =>
      (trends?.monthlyTimeline ?? []).flatMap((month) => [
        { month: month.shortLabel, type: "Production", value: month.productionQuantity },
        { month: month.shortLabel, type: "Transformation", value: month.transformationOutput },
      ]),
    [trends]
  );

  const treasuryCompositionData = trends?.treasuryComposition ?? [];

  const metricCards = useMemo(() => {
    if (!snapshot || !operations) return [];

    return [
      {
        key: "treasury",
        title: "Trésorerie globale",
        value: formatCompactMoney(snapshot.treasuryTotal),
        helper: `${formatMoney(snapshot.totalBankBalance)} banque + ${formatMoney(
          snapshot.totalCashBalance
        )} caisse`,
        accent: COLORS.blue,
        icon: <BankOutlined />,
      },
      {
        key: "inventory",
        title: "Stock valorisé",
        value: formatCompactMoney(snapshot.inventoryValue),
        helper: `${snapshot.openLotsCount} lot(s) ouverts, ${snapshot.blockedLotsCount} bloqué(s)`,
        accent: COLORS.teal,
        icon: <ClusterOutlined />,
      },
      {
        key: "production",
        title: "Production du mois",
        value: formatCompactValue(snapshot.monthlyProductionVolume, "kg"),
        helper: `${operations.summary.monthlyTransformationsCount} transformation(s), ${formatCompactValue(
          operations.summary.monthlyTransformationOutput,
          "kg"
        )} en sortie`,
        accent: COLORS.green,
        icon: <ClusterOutlined />,
      },
      {
        key: "sales",
        title: "Ventes du mois",
        value: formatCompactMoney(snapshot.monthlySalesNet),
        helper: `${formatMoney(snapshot.monthlyEncaissements)} encaissés sur la période`,
        accent: COLORS.amber,
        icon: <ShopOutlined />,
      },
      {
        key: "receivables",
        title: "Reste à encaisser",
        value: formatCompactMoney(snapshot.pendingReceivables),
        helper: "Montants encore ouverts sur les ventes",
        accent: COLORS.red,
        icon: <DollarCircleOutlined />,
      },
      {
        key: "sites",
        title: "Réseau opérationnel",
        value: `${snapshot.activeSitesCount} site(s)`,
        helper: `${snapshot.activeLocationsCount} lieu(x) actif(s) suivis`,
        accent: COLORS.slate,
        icon: <ApartmentOutlined />,
      },
    ];
  }, [operations, snapshot]);

  const financeHealthScore = useMemo(() => {
    if (!snapshot || !finance) return 0;

    const treasuryCoverage = clampUnit(
      snapshot.treasuryTotal / Math.max(finance.expenses.total * 2, 1)
    );
    const collectionFlow = clampUnit(
      1 -
        snapshot.pendingReceivables /
          Math.max(snapshot.monthlySalesNet, snapshot.pendingReceivables, 1)
    );
    const approvalsReadiness = clampUnit(1 - snapshot.pendingPaymentsCount / 8);
    const reconciliationQuality = clampUnit(
      1 - finance.reconciliation.totalGap / Math.max(snapshot.treasuryTotal, 1)
    );

    return Math.round(
      (treasuryCoverage * 0.35 +
        collectionFlow * 0.25 +
        approvalsReadiness * 0.2 +
        reconciliationQuality * 0.2) *
        100
    );
  }, [finance, snapshot]);

  const productionHealthScore = useMemo(() => {
    if (!snapshot || !operations) return 0;

    const stockFluidity = clampUnit(
      1 - snapshot.blockedLotsCount / Math.max(snapshot.openLotsCount, snapshot.blockedLotsCount, 1)
    );
    const siteReadiness = snapshot.activeSitesCount > 0 ? 1 : 0.25;
    const productionActivity =
      snapshot.monthlyProductionVolume > 0 ? 1 : snapshot.openLotsCount > 0 ? 0.65 : 0.35;
    const transformationFlow =
      snapshot.monthlyProductionVolume > 0
        ? clampUnit(
            operations.summary.monthlyTransformationOutput /
              Math.max(snapshot.monthlyProductionVolume, 1)
          )
        : 0.7;
    const salesContinuity =
      snapshot.monthlySalesNet > 0
        ? 1
        : snapshot.pendingReceivables > 0
          ? 0.45
          : 0.7;

    return Math.round(
      (stockFluidity * 0.35 +
        siteReadiness * 0.15 +
        productionActivity * 0.2 +
        transformationFlow * 0.15 +
        salesContinuity * 0.15) *
        100
    );
  }, [operations, snapshot]);

  const financeFlowConfig = useMemo(
    () => ({
      data: financeChartData,
      xField: "month",
      yField: "value",
      seriesField: "type",
      isGroup: true,
      height: 280,
      color: [COLORS.amber, COLORS.green, COLORS.blue],
      legend: {
        position: "top",
      },
      columnStyle: { radius: [8, 8, 0, 0] },
      yAxis: {
        label: {
          formatter: (value: string | number) => compactCurrency.format(Number(value || 0)),
        },
      },
      tooltip: {
        formatter: (datum: { type: string; value: number }) => ({
          name: datum.type,
          value: formatMoney(datum.value),
        }),
      },
    }),
    [financeChartData]
  );

  const operationsFlowConfig = useMemo(
    () => ({
      data: operationsChartData,
      xField: "month",
      yField: "value",
      seriesField: "type",
      isGroup: true,
      height: 280,
      color: [COLORS.teal, COLORS.blue],
      legend: {
        position: "top",
      },
      columnStyle: { radius: [8, 8, 0, 0] },
      yAxis: {
        label: {
          formatter: (value: string | number) => compactNumber.format(Number(value || 0)),
        },
      },
      tooltip: {
        formatter: (datum: { type: string; value: number }) => ({
          name: datum.type,
          value: `${compactNumber.format(Number(datum.value || 0))} kg`,
        }),
      },
    }),
    [operationsChartData]
  );

  const treasuryCompositionConfig = useMemo(
    () => ({
      data: treasuryCompositionData,
      angleField: "amount",
      colorField: "label",
      height: 280,
      radius: 0.82,
      innerRadius: 0.58,
      color: [COLORS.blue, COLORS.green, COLORS.amber, COLORS.teal],
      legend: {
        position: "top",
      },
      tooltip: {
        formatter: (datum: { label: string; amount: number }) => ({
          name: datum.label,
          value: formatMoney(datum.amount),
        }),
      },
      interactions: [{ type: "element-active" }],
    }),
    [treasuryCompositionData]
  );

  if (!dashboardData && isLoading) {
    return <DashboardLoading />;
  }

  if (!dashboardData || !snapshot || !finance || !operations || !trends) {
    return (
      <div style={{ minHeight: "100%", padding: 24, background: pageBackground }}>
        <Card style={cardStyle} bodyStyle={{ padding: 24 }}>
          <Space direction="vertical" size="middle" style={{ width: "100%" }}>
            <Alert
              type="error"
              showIcon
              message="Impossible de charger le dashboard"
              description="Les indicateurs globaux n'ont pas pu être calculés pour le moment."
            />
            <Button icon={<ReloadOutlined />} onClick={() => refetch()} style={{ width: "fit-content" }}>
              Réessayer
            </Button>
          </Space>
        </Card>
      </div>
    );
  }

  const usingCachedSnapshot = !data && !!cachedData;

  return (
    <div style={{ minHeight: "100%", padding: 24, background: pageBackground }}>
      <Space direction="vertical" size="large" style={{ width: "100%" }}>
        <Card style={heroStyle} bodyStyle={{ padding: 28 }}>
          <Space direction="vertical" size={20} style={{ width: "100%", position: "relative" }}>
            <Row justify="space-between" align="middle" gutter={[12, 12]}>
              <Col flex="auto">
                <Space wrap size={8}>
                  <Tag color="cyan" style={{ borderRadius: 999, paddingInline: 10 }}>
                    {dashboardData.period.label}
                  </Tag>
                  <Tag color={usingCachedSnapshot ? "orange" : "green"} style={{ borderRadius: 999, paddingInline: 10 }}>
                    {usingCachedSnapshot ? "Vue cache" : "Temps réel"}
                  </Tag>
                  <Tag color="blue" style={{ borderRadius: 999, paddingInline: 10 }}>
                    Mis à jour {formatDateTime(dashboardData.generatedAt)}
                  </Tag>
                </Space>
              </Col>
              <Col>
                <Button
                  icon={<ReloadOutlined />}
                  onClick={() => refetch()}
                  loading={isFetching}
                  style={{
                    borderRadius: 999,
                    border: "1px solid rgba(255,255,255,0.16)",
                    background: "rgba(255,255,255,0.08)",
                    color: "#fff",
                  }}
                >
                  Actualiser
                </Button>
              </Col>
            </Row>

            <Row gutter={[18, 18]} align="stretch">
              <Col xs={24} xl={10}>
                <Space direction="vertical" size={16} style={{ width: "100%", height: "100%" }}>
                  <div>
                    <Title level={2} style={{ margin: 0, color: "#f8fafc" }}>
                      Vue de pilotage
                    </Title>
                    <Text style={{ color: "rgba(226,232,240,0.84)", fontSize: 14, lineHeight: 1.7 }}>
                      Une lecture synthétique de la finance, de la production et du stock, avec le
                      détail laissé aux pages métier.
                    </Text>
                  </div>

                  <Row gutter={[10, 10]}>
                    <Col xs={12}>
                      <Card
                        bordered={false}
                        bodyStyle={{ padding: 14 }}
                        style={{ borderRadius: 18, background: "rgba(255,255,255,0.10)" }}
                      >
                        <Text style={{ color: "rgba(226,232,240,0.72)", fontSize: 12 }}>
                          Sites actifs
                        </Text>
                        <div style={{ color: "#fff", fontSize: 24, fontWeight: 800 }}>
                          {snapshot.activeSitesCount}
                        </div>
                      </Card>
                    </Col>
                    <Col xs={12}>
                      <Card
                        bordered={false}
                        bodyStyle={{ padding: 14 }}
                        style={{ borderRadius: 18, background: "rgba(255,255,255,0.10)" }}
                      >
                        <Text style={{ color: "rgba(226,232,240,0.72)", fontSize: 12 }}>
                          Lieux actifs
                        </Text>
                        <div style={{ color: "#fff", fontSize: 24, fontWeight: 800 }}>
                          {snapshot.activeLocationsCount}
                        </div>
                      </Card>
                    </Col>
                    <Col xs={12}>
                      <Card
                        bordered={false}
                        bodyStyle={{ padding: 14 }}
                        style={{ borderRadius: 18, background: "rgba(255,255,255,0.10)" }}
                      >
                        <Text style={{ color: "rgba(226,232,240,0.72)", fontSize: 12 }}>
                          Ventes du mois
                        </Text>
                        <div style={{ color: "#fff", fontSize: 18, fontWeight: 800 }}>
                          {formatCompactMoney(snapshot.monthlySalesNet)}
                        </div>
                      </Card>
                    </Col>
                    <Col xs={12}>
                      <Card
                        bordered={false}
                        bodyStyle={{ padding: 14 }}
                        style={{ borderRadius: 18, background: "rgba(255,255,255,0.10)" }}
                      >
                        <Text style={{ color: "rgba(226,232,240,0.72)", fontSize: 12 }}>
                          Alertes directes
                        </Text>
                        <div style={{ color: "#fff", fontSize: 24, fontWeight: 800 }}>
                          {snapshot.pendingPaymentsCount + snapshot.blockedLotsCount}
                        </div>
                      </Card>
                    </Col>
                  </Row>
                </Space>
              </Col>

              <Col xs={24} md={12} xl={7}>
                <HealthWheel
                  title="Santé financière"
                  score={financeHealthScore}
                  helper={`${formatMoney(snapshot.treasuryTotal)} disponibles et ${formatMoney(
                    snapshot.pendingReceivables
                  )} à encaisser.`}
                />
              </Col>

              <Col xs={24} md={12} xl={7}>
                <HealthWheel
                  title="Santé production"
                  score={productionHealthScore}
                  helper={`${formatCompactValue(snapshot.monthlyProductionVolume, "kg")} produits, ${snapshot.blockedLotsCount} lot(s) bloqué(s).`}
                />
              </Col>
            </Row>
          </Space>
        </Card>

        <Row gutter={[18, 18]}>
          {metricCards.map((item) => (
            <Col key={item.key} xs={24} sm={12} xl={8}>
              <MetricCard {...item} />
            </Col>
          ))}
        </Row>

        {alerts.length ? (
          <SectionCard
            title="Signaux à suivre"
            subtitle="Un résumé rapide des sujets qui méritent une action ou une vigilance."
          >
            <Row gutter={[12, 12]}>
              {alerts.map((alert, index) => (
                <Col key={`${alert.scope || "global"}-${index}`} xs={24} md={12} xl={8}>
                  <Alert
                    showIcon
                    type={resolveAlertType(alert.level)}
                    message={alert.scope === "operations" ? "Opérations" : "Finance"}
                    description={alert.message}
                    style={{ borderRadius: 18, height: "100%" }}
                  />
                </Col>
              ))}
            </Row>
          </SectionCard>
        ) : null}

        <SectionCard
          title="Accès rapide"
          subtitle="Des raccourcis compacts pour ouvrir vite les pages utiles sans charger visuellement le dashboard."
        >
          <Space wrap size={[10, 10]}>
            {quickLinks.map((link) => (
              <QuickLinkPill
                key={link.path}
                title={link.title}
                accent={link.accent}
                icon={link.icon}
                onClick={() => navigate(link.path)}
              />
            ))}
          </Space>
        </SectionCard>

        <Row gutter={[18, 18]}>
          <Col xs={24} xl={12}>
            <SectionCard
              title="Pulse financier"
              subtitle="Lecture condensée des dépenses, encaissements ventes et alimentations sur 12 mois."
              extra={
                <Tag color="blue" style={{ borderRadius: 999, paddingInline: 10 }}>
                  {formatMoney(finance.expenses.total)} dépensés ce mois
                </Tag>
              }
            >
              {financeChartData.length ? (
                <Column {...financeFlowConfig} />
              ) : (
                <EmptySection description="Aucun flux financier disponible." />
              )}
            </SectionCard>
          </Col>
          <Col xs={24} xl={12}>
            <SectionCard
              title="Pulse opérationnel"
              subtitle="Lecture synthétique de la production et de la transformation sur 12 mois."
              extra={
                <Tag color="green" style={{ borderRadius: 999, paddingInline: 10 }}>
                  {formatCompactValue(operations.summary.monthlyProductionVolume, "kg")} ce mois
                </Tag>
              }
            >
              {operationsChartData.length ? (
                <Column {...operationsFlowConfig} />
              ) : (
                <EmptySection description="Aucune donnée opérationnelle disponible." />
              )}
            </SectionCard>
          </Col>
        </Row>

        <Row gutter={[18, 18]}>
          <Col xs={24} xl={10}>
            <SectionCard
              title="Composition pilotée"
              subtitle="Répartition entre banque, caisse, chèques et stock valorisé."
            >
              {treasuryCompositionData.length ? (
                <Pie {...treasuryCompositionConfig} />
              ) : (
                <EmptySection description="Aucune composition disponible." />
              )}
            </SectionCard>
          </Col>

          <Col xs={24} xl={14}>
            <SectionCard
              title="Sites à plus fort impact"
              subtitle="Les sites les plus visibles en production, stock et ventes pour prioriser le suivi."
              extra={
                <Button type="link" onClick={() => navigate("/operations/production")}>
                  Ouvrir production
                </Button>
              }
            >
              <Space direction="vertical" size={12} style={{ width: "100%" }}>
                {operations.topSites.length ? (
                  operations.topSites.map((site) => (
                    <ListRow
                      key={site.id}
                      title={site.nom}
                      subtitle={siteSubtitle(site)}
                      value={formatMoney(site.inventoryValue)}
                      extra={
                        <Text style={{ color: COLORS.muted, fontSize: 12 }}>
                          {formatCompactValue(site.productionVolume, "kg")} prod. •{" "}
                          {formatCompactMoney(site.salesNet)} ventes
                        </Text>
                      }
                    />
                  ))
                ) : (
                  <EmptySection description="Aucun site opérationnel à mettre en avant." />
                )}
              </Space>
            </SectionCard>
          </Col>
        </Row>

        <Row gutter={[18, 18]}>
          <Col xs={24} xl={12}>
            <SectionCard
              title="Validations finance à traiter"
              subtitle="Le dashboard ne remplace pas la page Besoins. Il signale juste les paiements qui méritent une action rapide."
              extra={
                <Button type="link" onClick={() => navigate("/finance/besoins")}>
                  Aller aux besoins
                </Button>
              }
            >
              <Space direction="vertical" size={12} style={{ width: "100%" }}>
                {finance.approvals.items.length ? (
                  finance.approvals.items.map((item) => (
                    <ListRow
                      key={item.id}
                      title={item.numeroPaiement}
                      subtitle={`${item.demandeNumero || "Sans besoin"} • ${item.typeDepense || "Type non renseigné"} • ${item.sourceLabel}`}
                      value={formatMoney(item.montant)}
                      extra={
                        <Text style={{ color: COLORS.muted, fontSize: 12 }}>
                          {formatDateTime(item.datePaiement)}
                        </Text>
                      }
                    />
                  ))
                ) : (
                  <EmptySection description="Aucun paiement en attente pour l’instant." />
                )}
              </Space>
            </SectionCard>
          </Col>

          <Col xs={24} xl={12}>
            <SectionCard
              title="Encaissements à surveiller"
              subtitle="Le dashboard montre uniquement les ventes encore ouvertes pour accélérer le suivi, sans répéter tout l’écran production."
              extra={
                <Button type="link" onClick={() => navigate("/operations/production")}>
                  Aller à production
                </Button>
              }
            >
              <Space direction="vertical" size={12} style={{ width: "100%" }}>
                {operations.receivables.length ? (
                  operations.receivables.map((item) => (
                    <ListRow
                      key={item.id}
                      title={item.numeroVente}
                      subtitle={receivableSubtitle(item)}
                      value={formatMoney(item.resteAEncaisser)}
                      extra={
                        <Text style={{ color: COLORS.muted, fontSize: 12 }}>
                          Net {formatMoney(item.montantNet)}
                        </Text>
                      }
                    />
                  ))
                ) : (
                  <EmptySection description="Aucun reste à encaisser significatif." />
                )}
              </Space>
            </SectionCard>
          </Col>
        </Row>

        {error && dashboardData ? (
          <Alert
            showIcon
            type="warning"
            message="Affichage sur données mises en cache"
            description="La dernière actualisation a échoué. Le dashboard affiche le dernier snapshot disponible."
            style={{ borderRadius: 18 }}
          />
        ) : null}
      </Space>
    </div>
  );
};

export default DashboardPage;
