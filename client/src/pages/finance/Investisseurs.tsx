import { useMemo, useState } from "react";
import {
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  ArrowLeftOutlined,
  BankOutlined,
  CalendarOutlined,
  EditOutlined,
  EyeOutlined,
  PhoneOutlined,
  PlusOutlined,
  SearchOutlined,
  SafetyOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import {
  Investisseur,
  useCreateInvestisseurMutation,
  useGetInvestisseursQuery,
  useUpdateInvestisseurMutation,
} from "../../redux/slices/investisseurSlice";
import NumericInput from "../../components/ui/NumericInput";

const { Title, Text } = Typography;

const surfaceCardClass =
  "overflow-hidden rounded-[24px] border-0 shadow-[0_16px_40px_rgba(15,23,42,0.07)]";

const tableClassName =
  "[&_.ant-table]:bg-transparent [&_.ant-table-container]:!border-0 [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-slate-200 [&_.ant-table-thead>tr>th]:!bg-slate-100/80 [&_.ant-table-thead>tr>th]:!py-4 [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-[0.18em] [&_.ant-table-tbody>tr>td]:!border-slate-100 [&_.ant-table-tbody>tr>td]:!py-4";

const darkGlassButtonClass =
  "border-white/20 bg-white/10 text-white hover:!border-white/35 hover:!bg-white/15 hover:!text-white";

const gradientActionButtonClass =
  "rounded-full border-0 bg-gradient-to-r from-emerald-500 via-emerald-600 to-cyan-600 shadow-[0_16px_32px_rgba(5,150,105,0.28)]";

const statutColor: Record<string, string> = {
  actif: "green",
  inactif: "volcano",
};

const resultStatutColor: Record<string, string> = {
  beneficiaire: "green",
  perte: "red",
  equilibre: "gold",
};

const formatMoney = (value?: number | string | null) =>
  `${Number(value || 0).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} UM`;

const formatPercentage = (value?: number | string | null) =>
  `${Number(value || 0).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}%`;

const formatSignedMoney = (value?: number | string | null) => {
  const amount = Number(value || 0);
  const sign = amount > 0 ? "+" : amount < 0 ? "-" : "";
  return `${sign}${formatMoney(Math.abs(amount))}`;
};

const getResultLabel = (value?: number | string | null) => {
  const amount = Number(value || 0);
  if (amount > 0) return "Bénéficiaire";
  if (amount < 0) return "En perte";
  return "À l'équilibre";
};

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR");
};

const getInitials = (record: Investisseur) =>
  record.nom
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "IV";

const InvestisseursPage = () => {
  const { data: investisseurs = [], isFetching } = useGetInvestisseursQuery();
  const [createInvestisseur, { isLoading: creating }] = useCreateInvestisseurMutation();
  const [updateInvestisseur, { isLoading: updating }] = useUpdateInvestisseurMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [editing, setEditing] = useState<Investisseur | null>(null);
  const [selectedInvestisseur, setSelectedInvestisseur] = useState<Investisseur | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatut, setFilterStatut] = useState<string | undefined>();

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return investisseurs.filter((investisseur) => {
      const matchesStatut = filterStatut ? investisseur.statut === filterStatut : true;
      const matchesTerm =
        !term ||
        investisseur.nom.toLowerCase().includes(term) ||
        (investisseur.numero || "").toLowerCase().includes(term);

      return matchesStatut && matchesTerm;
    });
  }, [investisseurs, search, filterStatut]);

  const activeCount = investisseurs.filter((item) => item.statut === "actif").length;
  const inactiveCount = investisseurs.filter((item) => item.statut === "inactif").length;
  const totalInvesti = investisseurs.reduce(
    (sum, item) => sum + Number(item.finance?.totalInvesti || 0),
    0
  );
  const totalRetourne = investisseurs.reduce(
    (sum, item) => sum + Number(item.finance?.totalRetourne || 0),
    0
  );
  const totalResultatBrut = investisseurs.reduce(
    (sum, item) => sum + Number(item.finance?.resultatBrut || 0),
    0
  );
  const beneficiairesCount = investisseurs.filter(
    (item) => Number(item.finance?.resultatBrut || 0) > 0
  ).length;
  const pertesCount = investisseurs.filter(
    (item) => Number(item.finance?.resultatBrut || 0) < 0
  ).length;

  const metrics = useMemo(() => {
    const recentCount = investisseurs.filter((item) => {
      if (!item.createdAt) return false;
      return new Date(item.createdAt).getFullYear() === new Date().getFullYear();
    }).length;

    return {
      visibleCount: filtered.length,
      recentCount,
      activeCount,
      inactiveCount,
      totalInvesti,
      totalRetourne,
      totalResultatBrut,
      beneficiairesCount,
      pertesCount,
    };
  }, [
    filtered.length,
    investisseurs,
    activeCount,
    inactiveCount,
    totalInvesti,
    totalRetourne,
    totalResultatBrut,
    beneficiairesCount,
    pertesCount,
  ]);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ statut: "actif", pourcentageBeneficiaire: 0 });
    setModalOpen(true);
  };

  const openEdit = (record: Investisseur) => {
    setEditing(record);
    form.setFieldsValue({
      ...record,
      pourcentageBeneficiaire: Number(record.pourcentageBeneficiaire || 0),
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    form.resetFields();
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editing) {
        const updated = await updateInvestisseur({ id: editing.id, data: values }).unwrap();
        if (selectedInvestisseur?.id === updated.id) {
          setSelectedInvestisseur(updated);
        }
        message.success("Investisseur mis à jour");
      } else {
        await createInvestisseur(values).unwrap();
        message.success("Investisseur créé");
      }
      closeModal();
    } catch (err: any) {
      if (err?.data?.message) {
        message.error(err.data.message);
      }
    }
  };

  const investorColumns: ColumnsType<Investisseur> = [
    {
      title: "Investisseur",
      key: "nom",
      render: (_value, record) => (
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 via-cyan-500 to-slate-700 text-sm font-bold text-white shadow-md">
            {getInitials(record)}
          </div>
          <div className="min-w-0">
            <Text strong className="!block !text-slate-900">
              {record.nom}
            </Text>
            <Text type="secondary" className="!block truncate">
              Suivi détaillé dans la fiche
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: "Coordonnées",
      key: "coordonnees",
      render: (_value, record) => (
        <div className="space-y-1">
          <Tag color={statutColor[record.statut] || "default"}>{record.statut}</Tag>
          <div className="flex items-center gap-2 text-slate-500">
            <PhoneOutlined className="text-slate-400" />
            <span>{record.numero || "Numéro non renseigné"}</span>
          </div>
        </div>
      ),
    },
    {
      title: "Investissement",
      key: "finance",
      render: (_value, record) => (
        <div className="space-y-1">
          <Text className="!block !text-slate-800">
            Donné: {formatMoney(record.finance?.totalInvesti)}
          </Text>
          <Text type="secondary" className="!block">
            Retourné: {formatMoney(record.finance?.totalRetourne)}
          </Text>
          <Text type="secondary" className="!block">
            Reste: {formatMoney(record.finance?.restantARendre)}
          </Text>
          <Text className="!block !text-slate-800">
            Résultat: {formatSignedMoney(record.finance?.resultatBrut)}
          </Text>
          <div>
            <Tag color={resultStatutColor[record.finance?.statutResultat || "equilibre"] || "default"}>
              {getResultLabel(record.finance?.resultatBrut)}
            </Tag>
          </div>
          <Text type="secondary" className="!block">
            Part bénéficiaire: {formatPercentage(record.pourcentageBeneficiaire)}
          </Text>
        </div>
      ),
    },
    {
      title: "Créé le",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (value: string) => formatDate(value),
    },
    {
      title: "Actions",
      key: "actions",
      width: 170,
      render: (_value, record) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} onClick={() => setSelectedInvestisseur(record)}>
            Ouvrir
          </Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>
            Modifier
          </Button>
        </Space>
      ),
    },
  ];

  const selectedFinance = selectedInvestisseur?.finance;

  return (
    <div className="space-y-6 p-6">
      {!selectedInvestisseur ? (
        <>
          <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 px-5 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)]">
            <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-2xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur">
                  <WalletOutlined />
                  Relations investisseurs
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  Gestion des investisseurs
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Vue structurée des investisseurs, qu&apos;ils soient externes ou internes, avec
                  leurs coordonnées, leurs apports, leurs retours et leur résultat brut pour un
                  suivi plus lisible et plus professionnel.
                </p>
              </div>

              <span className="text-xs font-medium text-slate-200/80">
                {filtered.length} visible{filtered.length > 1 ? "s" : ""}
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Investisseurs visibles
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {metrics.visibleCount}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Total base: {investisseurs.length} | Inactifs: {metrics.inactiveCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-cyan-50 p-3 text-cyan-700">
                  <TeamOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Investisseurs actifs
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {metrics.activeCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                  <SafetyOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Investisseurs bénéficiaires
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {metrics.beneficiairesCount}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    En perte: {metrics.pertesCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                  <SafetyOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Résultat brut global
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatSignedMoney(metrics.totalResultatBrut)}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Retourné: {formatMoney(metrics.totalRetourne)}
                  </p>
                </div>
                <div className="rounded-2xl bg-violet-50 p-3 text-violet-700">
                  <WalletOutlined />
                </div>
              </div>
            </div>
          </div>

          <Card
            className={`border-0 ${surfaceCardClass}`}
            title={
              <div className="flex flex-col gap-4 py-1">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                  <div>
                    <span className="block text-base font-semibold text-slate-900">
                      Répertoire des investisseurs
                    </span>
                    <span className="block text-xs font-medium text-slate-500">
                      Vue claire avec accès direct à une fiche détaillée intégrée à la page.
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Input
                      prefix={<SearchOutlined />}
                      placeholder="Rechercher nom ou numéro"
                      allowClear
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-full sm:w-[320px]"
                    />
                    <Select
                      allowClear
                      placeholder="Filtrer statut"
                      value={filterStatut}
                      onChange={(value) => setFilterStatut(value || undefined)}
                      className="w-full sm:w-[180px]"
                      options={[
                        { value: "actif", label: "Actif" },
                        { value: "inactif", label: "Inactif" },
                      ]}
                    />
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {filtered.length} visible{filtered.length > 1 ? "s" : ""}
                    </span>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={openCreate}
                      className={gradientActionButtonClass}
                    >
                      Nouvel investisseur
                    </Button>
                  </div>
                </div>
              </div>
            }
          >
            <Table
              dataSource={filtered}
              loading={isFetching}
              rowKey="id"
              pagination={{ pageSize: 8 }}
              columns={investorColumns}
              className={tableClassName}
              rowClassName={(record, index) =>
                `${index % 2 === 0 ? "bg-white" : "bg-slate-50/40"} ${record.statut === "inactif" ? "opacity-80" : ""}`
              }
              locale={{
                emptyText: (
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      Aucun investisseur trouvé
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ajuste la recherche ou ajoute un nouvel investisseur.
                    </p>
                  </div>
                ),
              }}
            />
          </Card>
        </>
      ) : (
        <>
          <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 px-5 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)]">
            <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-3xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur">
                  <UserOutlined />
                  Fiche investisseur
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  {selectedInvestisseur.nom}
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Fiche lisible de l&apos;investisseur avec ses coordonnées principales et ses
                  repères utiles pour le suivi de relation.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">
                    Contact: {selectedInvestisseur.numero || "—"}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">
                    % bénéficiaire: {formatPercentage(selectedInvestisseur.pourcentageBeneficiaire)}
                  </span>
                  <Tag
                    color={resultStatutColor[selectedFinance?.statutResultat || "equilibre"] || "default"}
                  >
                    {getResultLabel(selectedFinance?.resultatBrut)}
                  </Tag>
                  <Tag color={statutColor[selectedInvestisseur.statut] || "default"}>
                    {selectedInvestisseur.statut}
                  </Tag>
                </div>
              </div>

              <Space wrap>
                <Button
                  icon={<ArrowLeftOutlined />}
                  onClick={() => setSelectedInvestisseur(null)}
                  className={darkGlassButtonClass}
                >
                  Retour aux investisseurs
                </Button>
                <Button
                  icon={<EditOutlined />}
                  onClick={() => openEdit(selectedInvestisseur)}
                  className="rounded-full border-0 bg-white text-slate-900 shadow-sm hover:!bg-slate-100"
                >
                  Modifier
                </Button>
              </Space>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Total investi
                  </p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {formatMoney(selectedFinance?.totalInvesti)}
                  </p>
                </div>
                <div className="rounded-2xl bg-cyan-50 p-3 text-cyan-700">
                  <WalletOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Total retourné
                  </p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {formatMoney(selectedFinance?.totalRetourne)}
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                  <WalletOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Reste à rendre
                  </p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {formatMoney(selectedFinance?.restantARendre)}
                  </p>
                </div>
                <div className="rounded-2xl bg-indigo-50 p-3 text-indigo-700">
                  <SafetyOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Résultat brut
                  </p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {formatSignedMoney(selectedFinance?.resultatBrut)}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Capital en cours: {formatMoney(selectedFinance?.capitalEnCours)}
                  </p>
                </div>
                <div className="rounded-2xl bg-violet-50 p-3 text-violet-700">
                  <BankOutlined />
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
            <Card
              className={`border-0 ${surfaceCardClass}`}
              title={
                <div>
                  <span className="block text-base font-semibold text-slate-900">
                    Informations détaillées
                  </span>
                  <span className="block text-xs font-medium text-slate-500">
                    Coordonnées principales et repères de création.
                  </span>
                </div>
              }
            >
              <Descriptions
                column={1}
                bordered
                size="small"
                labelStyle={{ width: "34%", fontWeight: 600 }}
              >
                <Descriptions.Item label={<Space><UserOutlined /> Investisseur</Space>}>
                  {selectedInvestisseur.nom}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><PhoneOutlined /> Numéro</Space>}>
                  {selectedInvestisseur.numero || "—"}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><WalletOutlined /> % bénéficiaire</Space>}>
                  {formatPercentage(selectedInvestisseur.pourcentageBeneficiaire)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><SafetyOutlined /> Statut</Space>}>
                  <Tag color={statutColor[selectedInvestisseur.statut] || "default"}>
                    {selectedInvestisseur.statut}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label={<Space><WalletOutlined /> Total investi</Space>}>
                  {formatMoney(selectedFinance?.totalInvesti)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><WalletOutlined /> Total retourné</Space>}>
                  {formatMoney(selectedFinance?.totalRetourne)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><SafetyOutlined /> Reste à rendre</Space>}>
                  {formatMoney(selectedFinance?.restantARendre)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><BankOutlined /> Capital en cours</Space>}>
                  {formatMoney(selectedFinance?.capitalEnCours)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><SafetyOutlined /> Résultat brut</Space>}>
                  {formatSignedMoney(selectedFinance?.resultatBrut)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><SafetyOutlined /> Statut financier</Space>}>
                  <Tag
                    color={resultStatutColor[selectedFinance?.statutResultat || "equilibre"] || "default"}
                  >
                    {getResultLabel(selectedFinance?.resultatBrut)}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label={<Space><BankOutlined /> Comptes liés</Space>}>
                  {selectedFinance?.nombreComptes ?? 0}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><WalletOutlined /> Taux de recouvrement</Space>}>
                  {formatPercentage(selectedFinance?.tauxRecouvrement)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><CalendarOutlined /> Créé le</Space>}>
                  {formatDate(selectedInvestisseur.createdAt)}
                </Descriptions.Item>
              </Descriptions>
            </Card>

            <Card
              className={`border-0 ${surfaceCardClass}`}
              title={
                <div>
                  <span className="block text-base font-semibold text-slate-900">
                    Vue rapide
                  </span>
                  <span className="block text-xs font-medium text-slate-500">
                    Bloc de lecture courte pour retrouver les informations essentielles.
                  </span>
                </div>
              }
            >
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Synthèse relation
                  </p>
                  <p className="mt-3 text-sm leading-6 text-slate-700">
                    Cette fiche suit les apports de l'investisseur, ce qui lui a déjà été
                    retourné, ce qui reste immobilisé et si le projet est aujourd'hui
                    bénéficiaire, à l'équilibre ou en perte.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Contact principal
                    </p>
                    <p className="mt-2 font-semibold text-slate-900">
                      {selectedInvestisseur.numero || "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Résultat brut
                    </p>
                    <p className="mt-2 font-semibold text-slate-900">
                      {formatSignedMoney(selectedFinance?.resultatBrut)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Part bénéficiaire
                    </p>
                    <p className="mt-2 font-semibold text-slate-900">
                      {formatPercentage(selectedInvestisseur.pourcentageBeneficiaire)}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}

      <Modal
        title={editing ? "Modifier l'investisseur" : "Nouvel investisseur"}
        open={modalOpen}
        onCancel={closeModal}
        onOk={handleSubmit}
        confirmLoading={creating || updating}
        okText="Enregistrer"
      >
        <Form layout="vertical" form={form}>
          <Form.Item
            name="nom"
            label="Nom complet"
            rules={[{ required: true, message: "Nom obligatoire" }]}
          >
            <Input placeholder="Nom de l'investisseur" />
          </Form.Item>
          <Form.Item
            name="numero"
            label="Numéro"
            rules={[{ required: true, message: "Numéro obligatoire" }]}
          >
            <Input placeholder="Contact ou identifiant investisseur" />
          </Form.Item>
          <Form.Item
            name="pourcentageBeneficiaire"
            label="% bénéficiaire"
            initialValue={0}
            rules={[
              { required: true, message: "Le pourcentage bénéficiaire est obligatoire" },
              {
                validator: async (_, value) => {
                  if (value === undefined || value === null || value === "") {
                    throw new Error("Le pourcentage bénéficiaire est obligatoire");
                  }

                  const numericValue = Number(value);
                  if (Number.isNaN(numericValue) || numericValue < 0 || numericValue > 100) {
                    throw new Error("Le pourcentage doit être compris entre 0 et 100");
                  }
                },
              },
            ]}
          >
            <NumericInput min={0} max={100} precision={2} className="w-full" />
          </Form.Item>
          <Form.Item
            name="statut"
            label="Statut"
            initialValue="actif"
            rules={[{ required: true, message: "Statut obligatoire" }]}
          >
            <Select
              options={[
                { value: "actif", label: "Actif" },
                { value: "inactif", label: "Inactif" },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default InvestisseursPage;
