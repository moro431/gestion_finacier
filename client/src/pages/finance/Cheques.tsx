import { useMemo, useState } from "react";
import {
  Button,
  Card,
  DatePicker,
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
import NumericInput from "../../components/ui/NumericInput";
import {
  ProfessionalFormActions,
  ProfessionalFormModalTitle,
  ProfessionalFormNotice,
  ProfessionalFormSection,
  proDatePickerClassName,
  proInputClassName,
  proSelectClassName,
} from "../../components/ui/ProfessionalForm";
import {
  ArrowLeftOutlined,
  BankOutlined,
  CalendarOutlined,
  EditOutlined,
  EyeOutlined,
  FileDoneOutlined,
  PlusOutlined,
  SafetyOutlined,
  SearchOutlined,
  TeamOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import {
  useGetChequesQuery,
  useCreateChequeMutation,
  useUpdateChequeStatusMutation,
  Cheque,
} from "../../redux/slices/chequeSlice";
import { useGetBanquesQuery } from "../../redux/slices/banqueSlice";
import { useGetComptesQuery } from "../../redux/slices/compteBancaireSlice";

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
  en_attente: "gold",
  encaisse: "green",
  rejete: "red",
  expire: "volcano",
};

const statutLabel: Record<string, string> = {
  en_attente: "En attente",
  encaisse: "Encaissé",
  rejete: "Rejeté",
  expire: "Expiré",
};

const sourceLabel: Record<string, string> = {
  externe: "Externe",
  interne: "Interne",
};

const currency = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatMoney = (value: number | string | null | undefined) =>
  `${currency.format(Number(value || 0))} UM`;

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR");
};

const isFinalChequeStatus = (statut?: string) =>
  statut === "encaisse" || statut === "rejete" || statut === "expire";

const ChequesPage = () => {
  const [filters, setFilters] = useState<{ banqueId?: string; statut?: string }>({});
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const { data, isFetching } = useGetChequesQuery({
    ...filters,
    page: pagination.page,
    limit: pagination.limit,
  });
  const { data: banquesData } = useGetBanquesQuery();
  const { data: comptes = [] } = useGetComptesQuery();

  const [createCheque, { isLoading: creating }] = useCreateChequeMutation();
  const [updateStatus, { isLoading: updatingStatus }] =
    useUpdateChequeStatusMutation();

  const [form] = Form.useForm();
  const [statusForm] = Form.useForm();
  const [modalOpen, setModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [detailCheque, setDetailCheque] = useState<Cheque | null>(null);
  const [statusTargetCheque, setStatusTargetCheque] = useState<Cheque | null>(null);
  const [search, setSearch] = useState("");
  const selectedBanqueId = Form.useWatch("banqueId", form);
  const selectedStatus = Form.useWatch("statut", statusForm);

  const cheques = data?.cheques ?? [];
  const banques = banquesData?.banques ?? [];
  const comptesActifsDeLaBanque = useMemo(() => {
    if (!selectedBanqueId) return [];
    return comptes.filter(
      (compte) => compte.banqueId === selectedBanqueId && compte.statut === "actif"
    );
  }, [comptes, selectedBanqueId]);

  const filteredCheques = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return cheques;
    return cheques.filter((cheque) => {
      return (
        cheque.numeroCheque.toLowerCase().includes(term) ||
        (cheque.description ?? "").toLowerCase().includes(term) ||
        (cheque.banque?.nom ?? "").toLowerCase().includes(term) ||
        (cheque.compte?.numeroCompte ?? "").toLowerCase().includes(term)
      );
    });
  }, [cheques, search]);

  const metrics = useMemo(() => {
    const totalMontant = filteredCheques.reduce(
      (sum, cheque) => sum + Number(cheque.montant || 0),
      0
    );
    const pendingCount = filteredCheques.filter((cheque) => cheque.statut === "en_attente").length;
    const cashedCount = filteredCheques.filter((cheque) => cheque.statut === "encaisse").length;
    const expiredCount = filteredCheques.filter((cheque) => cheque.statut === "expire").length;

    return {
      visibleCount: filteredCheques.length,
      totalMontant,
      pendingCount,
      cashedCount,
      expiredCount,
    };
  }, [filteredCheques]);

  const openCreateModal = () => {
    form.resetFields();
    form.setFieldsValue({
      dateEmission: dayjs(),
      statut: "en_attente",
    });
    setModalOpen(true);
  };

  const openStatusModal = (record: Cheque) => {
    if (isFinalChequeStatus(record.statut)) {
      message.warning("Le statut final de ce cheque ne peut plus etre modifie.");
      return;
    }
    setStatusTargetCheque(record);
    statusForm.setFieldsValue({
      statut: record.statut,
      dateEncaissement: record.dateEncaissement
        ? dayjs(record.dateEncaissement)
        : dayjs(),
    });
    setStatusModalOpen(true);
  };

  const closeCreateModal = () => {
    setModalOpen(false);
    form.resetFields();
  };

  const closeStatusModal = () => {
    setStatusModalOpen(false);
    setStatusTargetCheque(null);
    statusForm.resetFields();
  };

  const handleCreate = async (values: any) => {
    try {
      await createCheque({
        numeroCheque: values.numeroCheque.trim(),
        montant: Number(values.montant),
        dateEmission: values.dateEmission.toISOString(),
        banqueId: values.banqueId,
        compteId: values.compteId,
        description: values.description?.trim() || undefined,
        typeSource: values.typeSource || "externe",
      }).unwrap();
      message.success("Chèque créé");
      closeCreateModal();
    } catch (error: any) {
      const errMsg = error?.data?.message || error?.error || "Échec de création du chèque";
      message.error(errMsg);
    }
  };

  const handleStatusUpdate = async (values: any) => {
    if (!statusTargetCheque) return;
    try {
      const updated = await updateStatus({
        id: statusTargetCheque.id,
        statut: values.statut,
        dateEncaissement: values.dateEncaissement
          ? values.dateEncaissement.toISOString()
          : undefined,
      }).unwrap();

      setDetailCheque((current) =>
        current?.id === updated.id ? { ...current, ...updated } : current
      );

      message.success("Statut mis à jour");
      closeStatusModal();
    } catch (error: any) {
      const errMsg = error?.data?.message || error?.error || "Échec de mise à jour";
      message.error(errMsg);
    }
  };

  const chequeColumns: ColumnsType<Cheque> = [
    {
      title: "Chèque",
      key: "numeroCheque",
      render: (_value, record) => (
        <div className="min-w-0">
          <Text strong className="!block !text-slate-900">
            {record.numeroCheque}
          </Text>
          <Text type="secondary" className="!block truncate">
            {record.description || "Description non renseignée"}
          </Text>
          <Text type="secondary" className="!block truncate">
            Compte: {record.compte?.numeroCompte || "—"}
          </Text>
        </div>
      ),
    },
    {
      title: "Montant",
      dataIndex: "montant",
      key: "montant",
      render: (value: string | number) => formatMoney(value),
    },
    {
      title: "Banque",
      key: "banque",
      render: (_value, record) =>
        record.banque ? (
          <div className="space-y-1">
            <Text className="!block !text-slate-700">{record.banque.nom}</Text>
            <Text type="secondary" className="!block">
              {record.banque.numeroCompte || "Compte non renseigné"}
            </Text>
          </div>
        ) : (
          "—"
        ),
    },
    {
      title: "Statut",
      dataIndex: "statut",
      key: "statut",
      render: (value: string) => (
        <Tag color={statutColor[value] || "default"}>
          {statutLabel[value] || value}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 170,
      render: (_value, record) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} onClick={() => setDetailCheque(record)}>
            Ouvrir
          </Button>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => openStatusModal(record)}
            disabled={isFinalChequeStatus(record.statut)}
          >
            Statut
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6 p-6">
      {!detailCheque ? (
        <>
          <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 px-5 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)]">
            <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-2xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur">
                  <FileDoneOutlined />
                  Portefeuille chèques
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  Gestion des chèques
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Vue claire des chèques, des montants, des statuts, des banques liées et des
                  comptes actifs utilisés au suivi financier.
                </p>
              </div>

              <span className="text-xs font-medium text-slate-200/80">
                {metrics.visibleCount} visible{metrics.visibleCount > 1 ? "s" : ""}
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Chèques visibles
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {metrics.visibleCount}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Total page: {data?.total ?? 0}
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
                    Montant visible
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(metrics.totalMontant)}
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
                    En attente
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {metrics.pendingCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
                  <SafetyOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Encaissés
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {metrics.cashedCount}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Expirés: {metrics.expiredCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-indigo-50 p-3 text-indigo-700">
                  <FileDoneOutlined />
                </div>
              </div>
            </div>
          </div>

          <Card
            className={`border-0 ${surfaceCardClass}`}
            title={
              <div className="flex flex-col gap-4 py-1">
                <div>
                  <span className="block text-base font-semibold text-slate-900">
                    Répertoire des chèques
                  </span>
                  <span className="block text-xs font-medium text-slate-500">
                    Fiche intégrée au clic pour lire le détail complet d&apos;un chèque.
                  </span>
                </div>

                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                  <Input
                    prefix={<SearchOutlined />}
                    placeholder="Rechercher numéro, description, banque ou compte"
                    allowClear
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full xl:max-w-[360px]"
                  />

                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                    <Select
                      placeholder="Filtrer par banque"
                      allowClear
                      className="min-w-[220px]"
                      value={filters.banqueId}
                      onChange={(value) =>
                        setFilters((current) => ({ ...current, banqueId: value || undefined }))
                      }
                      options={banques.map((banque: any) => ({
                        label: `${banque.nom} (${banque.numeroCompte || "—"})`,
                        value: banque.id,
                      }))}
                    />
                    <Select
                      placeholder="Filtrer par statut"
                      allowClear
                      className="min-w-[180px]"
                      value={filters.statut}
                      onChange={(value) =>
                        setFilters((current) => ({ ...current, statut: value || undefined }))
                      }
                      options={[
                        { value: "en_attente", label: "En attente" },
                        { value: "encaisse", label: "Encaissé" },
                        { value: "rejete", label: "Rejeté" },
                        { value: "expire", label: "Expiré" },
                      ]}
                    />
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={openCreateModal}
                      className={gradientActionButtonClass}
                    >
                      Nouveau chèque
                    </Button>
                  </div>
                </div>
              </div>
            }
          >
            <Table
              rowKey="id"
              dataSource={filteredCheques}
              columns={chequeColumns}
              loading={isFetching}
              className={tableClassName}
              rowClassName={(_, index) =>
                index % 2 === 0 ? "bg-white" : "bg-slate-50/40"
              }
              pagination={{
                current: data?.page ?? pagination.page,
                pageSize: data?.limit ?? pagination.limit,
                total: data?.total,
                onChange: (page, pageSize) => {
                  setPagination({ page, limit: pageSize });
                },
              }}
              locale={{
                emptyText: (
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      Aucun chèque trouvé
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ajuste les filtres ou crée un nouveau chèque.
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
                  <FileDoneOutlined />
                  Fiche chèque
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  {detailCheque.numeroCheque}
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Détail du chèque avec son statut, sa banque, les montants disponibles et ses
                  informations de traitement.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Tag color={statutColor[detailCheque.statut] || "default"}>
                    {statutLabel[detailCheque.statut] || detailCheque.statut}
                  </Tag>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">
                    Banque: {detailCheque.banque?.nom || "—"}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">
                    Compte: {detailCheque.compte?.numeroCompte || "—"}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">
                    Émis le: {formatDate(detailCheque.dateEmission)}
                  </span>
                </div>
              </div>

              <Space wrap>
                <Button
                  icon={<ArrowLeftOutlined />}
                  onClick={() => setDetailCheque(null)}
                  className={darkGlassButtonClass}
                >
                  Retour aux chèques
                </Button>
                <Button
                  icon={<EditOutlined />}
                  onClick={() => openStatusModal(detailCheque)}
                  disabled={isFinalChequeStatus(detailCheque.statut)}
                  className="rounded-full border-0 bg-white text-slate-900 shadow-sm hover:!bg-slate-100"
                >
                  Mettre à jour le statut
                </Button>
              </Space>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Montant nominal
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(detailCheque.montant)}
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
                    Montant utilisé
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(detailCheque.montantUtilise)}
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">
                  <WalletOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Montant disponible
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(detailCheque.montantDisponible)}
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
                    Date d&apos;encaissement
                  </p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {formatDate(detailCheque.dateEncaissement)}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <CalendarOutlined />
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
                    Montants, banque liée et paramètres du chèque.
                  </span>
                </div>
              }
            >
              <Descriptions
                column={1}
                bordered
                size="small"
                labelStyle={{ width: "38%", fontWeight: 600 }}
              >
                <Descriptions.Item label={<Space><FileDoneOutlined /> Chèque</Space>}>
                  {detailCheque.numeroCheque}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><WalletOutlined /> Montant nominal</Space>}>
                  {formatMoney(detailCheque.montant)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><WalletOutlined /> Montant utilisé</Space>}>
                  {formatMoney(detailCheque.montantUtilise)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><SafetyOutlined /> Montant disponible</Space>}>
                  {formatMoney(detailCheque.montantDisponible)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><BankOutlined /> Banque</Space>}>
                  {detailCheque.banque
                    ? `${detailCheque.banque.nom} (${detailCheque.banque.numeroCompte || "—"})`
                    : "—"}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><BankOutlined /> Compte</Space>}>
                  {detailCheque.compte?.numeroCompte || "—"}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><SafetyOutlined /> Statut</Space>}>
                  <Tag color={statutColor[detailCheque.statut] || "default"}>
                    {statutLabel[detailCheque.statut] || detailCheque.statut}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label={<Space><CalendarOutlined /> Date d&apos;émission</Space>}>
                  {formatDate(detailCheque.dateEmission)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><CalendarOutlined /> Date d&apos;encaissement</Space>}>
                  {formatDate(detailCheque.dateEncaissement)}
                </Descriptions.Item>
              </Descriptions>
            </Card>

            <Card
              className={`border-0 ${surfaceCardClass}`}
              title={
                <div>
                  <span className="block text-base font-semibold text-slate-900">
                    Lecture rapide
                  </span>
                  <span className="block text-xs font-medium text-slate-500">
                    Contexte opérationnel et commentaire du chèque.
                  </span>
                </div>
              }
            >
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Description
                  </p>
                  <p className="mt-3 text-sm leading-6 text-slate-700">
                    {detailCheque.description || "Aucune description renseignée pour ce chèque."}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Origine
                    </p>
                    <p className="mt-2 font-semibold text-slate-900">
                      {sourceLabel[detailCheque.typeSource || ""] || detailCheque.typeSource || "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Banque support
                    </p>
                    <p className="mt-2 font-semibold text-slate-900">
                      {detailCheque.banque?.nom || "—"}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        title={
          <ProfessionalFormModalTitle
            badge="Portefeuille cheques"
            title="Nouveau cheque"
            description="Prepare la creation du cheque avec un cadrage propre entre numero, montant, banque support et compte de rattachement."
          />
        }
        onCancel={closeCreateModal}
        footer={null}
        width={760}
        destroyOnClose
      >
        <Form layout="vertical" form={form} onFinish={handleCreate} className="space-y-5">
          <ProfessionalFormSection
            title="Identification du cheque"
            description="Renseigne le numero, le montant et la date d'emission pour cadrer correctement la piece."
          >
            <Form.Item
              label="Numero"
              name="numeroCheque"
              rules={[{ required: true, message: "Numero obligatoire" }]}
              extra="Utilise la reference cheque visible sur le support physique ou le journal de remise."
            >
              <Input placeholder="CHQ-2026-001" size="large" className={proInputClassName} />
            </Form.Item>

            <div className="grid gap-4 md:grid-cols-2">
              <Form.Item
                label="Montant"
                name="montant"
                rules={[{ required: true, message: "Montant obligatoire" }]}
              >
                <NumericInput
                  className="w-full"
                  min={0.01}
                  step={0.01}
                  precision={2}
                />
              </Form.Item>

              <Form.Item
                label="Date d'emission"
                name="dateEmission"
                rules={[{ required: true, message: "Date obligatoire" }]}
              >
                <DatePicker size="large" className={`w-full ${proDatePickerClassName}`} />
              </Form.Item>
            </div>
          </ProfessionalFormSection>

          <ProfessionalFormSection
            title="Rattachement financier"
            description="Lie le cheque a sa banque et au compte actif correspondant pour fiabiliser le suivi d'encaissement."
          >
            <Form.Item
              label="Banque"
              name="banqueId"
              rules={[{ required: true, message: "Banque obligatoire" }]}
            >
              <Select
                className={proSelectClassName}
                size="large"
                placeholder="Selectionner une banque"
                onChange={() => form.setFieldValue("compteId", undefined)}
                options={banques.map((banque: any) => ({
                  label: `${banque.nom} (${banque.numeroCompte || "—"})`,
                  value: banque.id,
                }))}
              />
            </Form.Item>

            <Form.Item
              label="Compte bancaire"
              name="compteId"
              rules={[{ required: true, message: "Compte obligatoire" }]}
              extra={
                selectedBanqueId
                  ? "Seuls les comptes actifs de la banque selectionnee sont proposes."
                  : "Choisis d'abord la banque pour debloquer la liste des comptes."
              }
            >
              <Select
                className={proSelectClassName}
                size="large"
                disabled={!selectedBanqueId}
                placeholder={
                  selectedBanqueId
                    ? "Selectionner un compte actif"
                    : "Choisir d'abord une banque"
                }
                options={comptesActifsDeLaBanque.map((compte) => ({
                  label: compte.investisseur?.nom
                    ? `${compte.numeroCompte} - ${compte.investisseur.nom}`
                    : `${compte.numeroCompte} - Compte interne`,
                  value: compte.id,
                }))}
                notFoundContent={
                  selectedBanqueId ? "Aucun compte actif disponible pour cette banque" : null
                }
              />
            </Form.Item>
          </ProfessionalFormSection>

          <ProfessionalFormSection
            title="Contexte de traitement"
            description="Ajoute le motif et la source du cheque pour faciliter la lecture par l'equipe finance."
          >
            <Form.Item label="Description" name="description" extra="Motif ou objet du cheque.">
              <Input placeholder="Motif du cheque" size="large" className={proInputClassName} />
            </Form.Item>

            <Form.Item label="Type d'origine" name="typeSource" initialValue="externe">
              <Select
                className={proSelectClassName}
                size="large"
                options={[
                  { value: "externe", label: "Externe" },
                  { value: "interne", label: "Interne" },
                ]}
              />
            </Form.Item>
          </ProfessionalFormSection>

          <ProfessionalFormNotice tone="info">
            Avant validation, verifie bien le rattachement compte/banque pour eviter un suivi d'encaissement sur le mauvais portefeuille.
          </ProfessionalFormNotice>

          <ProfessionalFormActions>
            <Button onClick={closeCreateModal}>Annuler</Button>
            <Button type="primary" htmlType="submit" loading={creating} className={gradientActionButtonClass}>
              Enregistrer
            </Button>
          </ProfessionalFormActions>
        </Form>
      </Modal>

      <Modal
        open={statusModalOpen}
        title={
          <ProfessionalFormModalTitle
            badge="Suivi d'encaissement"
            title={
              statusTargetCheque
                ? `Mettre a jour le statut - ${statusTargetCheque.numeroCheque}`
                : "Mettre a jour le statut"
            }
            description="Renseigne le statut reel du cheque et, si besoin, la date effective d'encaissement."
          />
        }
        onCancel={closeStatusModal}
        footer={null}
        width={680}
        destroyOnClose
      >
        <Form layout="vertical" form={statusForm} onFinish={handleStatusUpdate} className="space-y-5">
          <ProfessionalFormSection
            title="Statut du cheque"
            description="Choisis le statut courant pour refleter la situation reelle du cheque dans le portefeuille."
          >
            <Form.Item
              label="Statut"
              name="statut"
              rules={[{ required: true, message: "Statut obligatoire" }]}
            >
              <Select
                className={proSelectClassName}
                size="large"
                options={[
                  { value: "en_attente", label: "En attente" },
                  { value: "encaisse", label: "Encaisse" },
                  { value: "rejete", label: "Rejete" },
                  { value: "expire", label: "Expire" },
                ]}
              />
            </Form.Item>

            <Form.Item
              label="Date d'encaissement"
              name="dateEncaissement"
              extra="A renseigner si le cheque a effectivement ete encaisse."
              rules={[
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    const statut = getFieldValue("statut");
                    if (statut !== "encaisse") {
                      return Promise.resolve();
                    }

                    if (!value) {
                      return Promise.reject(
                        new Error("La date d'encaissement est obligatoire pour un cheque encaisse")
                      );
                    }

                    if (
                      statusTargetCheque?.dateEmission &&
                      value.isBefore(dayjs(statusTargetCheque.dateEmission), "day")
                    ) {
                      return Promise.reject(
                        new Error(
                          "La date d'encaissement ne peut pas etre anterieure a la date d'emission"
                        )
                      );
                    }

                    return Promise.resolve();
                  },
                }),
              ]}
            >
              <DatePicker
                size="large"
                className={`w-full ${proDatePickerClassName}`}
                disabled={selectedStatus !== "encaisse"}
                minDate={
                  statusTargetCheque?.dateEmission
                    ? dayjs(statusTargetCheque.dateEmission)
                    : undefined
                }
              />
            </Form.Item>
          </ProfessionalFormSection>

          <ProfessionalFormActions>
            <Button onClick={closeStatusModal}>Annuler</Button>
            <Button type="primary" htmlType="submit" loading={updatingStatus} className={gradientActionButtonClass}>
              Mettre a jour
            </Button>
          </ProfessionalFormActions>
        </Form>
      </Modal>
    </div>
  );
};

export default ChequesPage;
