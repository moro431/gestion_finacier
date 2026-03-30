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
import NumericInput from "../../components/ui/NumericInput";
import {
  ProfessionalFormActions,
  ProfessionalFormModalTitle,
  ProfessionalFormNotice,
  ProfessionalFormSection,
  proInputClassName,
  proSelectClassName,
  proTextAreaClassName,
} from "../../components/ui/ProfessionalForm";
import {
  AccountBookOutlined,
  ArrowDownOutlined,
  ArrowLeftOutlined,
  ArrowUpOutlined,
  BankOutlined,
  CalendarOutlined,
  EditOutlined,
  EyeOutlined,
  NumberOutlined,
  PlusOutlined,
  SearchOutlined,
  SafetyOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import {
  Caisse,
  useCreateCaisseMutation,
  useGetCaisseByIdQuery,
  useGetCaissesQuery,
  useUpdateCaisseMutation,
} from "../../redux/slices/caisseSlice";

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
  ouverte: "green",
  fermee: "volcano",
  suspendue: "gold",
};

const statutLabel: Record<string, string> = {
  ouverte: "Ouverte",
  fermee: "Fermée",
  suspendue: "Suspendue",
};

const alimentationTypeConfig: Record<string, { color: string; label: string }> = {
  cheque: { color: "blue", label: "Chèque" },
  depot_direct: { color: "green", label: "Dépôt direct" },
  retrait_bank: { color: "orange", label: "Retrait bancaire" },
  retrait_caisse: { color: "red", label: "Retrait caisse" },
  autre: { color: "default", label: "Autre" },
};

const retraitTypeConfig: Record<string, { color: string; label: string }> = {
  retrait_manuel: { color: "red", label: "Sortie manuelle" },
  paiement_besoin: { color: "gold", label: "Paiement de besoin" },
  paiement_salaire: { color: "volcano", label: "Paiement de salaire" },
};

const transactionStatusColor: Record<string, string> = {
  valide: "green",
  en_attente: "orange",
  rejete: "red",
  remboursee: "purple",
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

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("fr-FR");
};

const normalizeSearch = (value: unknown) => String(value ?? "").toLowerCase().trim();

type CaisseAlimentation = NonNullable<Caisse["alimentations"]>[number];
type CaisseRetrait = NonNullable<Caisse["retraits"]>[number];

const getStatutColor = (statut?: string) =>
  (statut ? statutColor[statut] : undefined) || "default";

const getStatutLabel = (statut?: string) =>
  (statut ? statutLabel[statut] : undefined) || statut || "—";

const getAlimentationType = (type?: string) =>
  alimentationTypeConfig[type || ""] || { color: "default", label: type || "—" };

const getRetraitType = (type?: string) =>
  retraitTypeConfig[type || ""] || { color: "default", label: type || "—" };

const CaissesPage = () => {
  const navigate = useNavigate();
  const { data, isFetching, refetch } = useGetCaissesQuery();
  const [createCaisse, { isLoading: creating }] = useCreateCaisseMutation();
  const [updateCaisse, { isLoading: updating }] = useUpdateCaisseMutation();

  const [form] = Form.useForm();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCaisse, setEditingCaisse] = useState<Caisse | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCaisse, setSelectedCaisse] = useState<Caisse | null>(null);
  const [retraitFilter, setRetraitFilter] = useState<
    "all" | "retrait_manuel" | "paiement_besoin" | "paiement_salaire"
  >("all");
  const [alimentationSearchField, setAlimentationSearchField] = useState<
    "all" | "date" | "montant" | "type" | "banque" | "reference" | "statut" | "observations"
  >("all");
  const [alimentationSearchTerm, setAlimentationSearchTerm] = useState("");
  const [retraitSearchField, setRetraitSearchField] = useState<
    "all" | "date" | "montant" | "type" | "source" | "reference" | "statut" | "observations"
  >("all");
  const [retraitSearchTerm, setRetraitSearchTerm] = useState("");

  const {
    data: selectedCaisseDetail,
    isFetching: detailLoading,
  } = useGetCaisseByIdQuery(selectedCaisse?.id || "", {
    skip: !selectedCaisse?.id,
  });

  const caisses = data?.caisses ?? [];
  const activeCaisse = selectedCaisseDetail ?? selectedCaisse;

  const filteredCaisses = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return caisses;

    return caisses.filter((caisse) => {
      return (
        caisse.nom.toLowerCase().includes(term) ||
        (caisse.responsable ?? "").toLowerCase().includes(term) ||
        (caisse.statut ?? "").toLowerCase().includes(term)
      );
    });
  }, [caisses, search]);

  const listMetrics = useMemo(() => {
    const totalSolde = caisses.reduce(
      (sum, caisse) => sum + Number(caisse.soldeActuel || 0),
      0
    );
    const totalOuverture = caisses.reduce(
      (sum, caisse) => sum + Number(caisse.soldeInitial || 0),
      0
    );
    const openCount = caisses.filter((caisse) => caisse.statut === "ouverte").length;
    const monitoredCount = caisses.filter((caisse) => caisse.statut !== "ouverte").length;

    return {
      totalSolde,
      totalOuverture,
      openCount,
      monitoredCount,
      visibleCount: filteredCaisses.length,
    };
  }, [caisses, filteredCaisses.length]);

  const getAlimentationBankName = (alimentation: CaisseAlimentation) =>
    alimentation.compte?.banque?.nom || alimentation.cheque?.banque?.nom || null;

  const getAlimentationReference = (alimentation: CaisseAlimentation) =>
    alimentation.compte?.numeroCompte ||
    alimentation.cheque?.numeroCheque ||
    alimentation.referenceTransaction ||
    null;

  const detailAlimentations = useMemo(
    () =>
      (activeCaisse?.alimentations ?? []).filter(
        (item) =>
          item.typeAlimentation !== "retrait_caisse" && Number(item.montant || 0) >= 0
      ),
    [activeCaisse]
  );

  const getAlimentationFieldValue = (
    item: CaisseAlimentation,
    field:
      | "all"
      | "date"
      | "montant"
      | "type"
      | "banque"
      | "reference"
      | "statut"
      | "observations"
  ) => {
    const values: Record<string, string> = {
      date: formatDateTime(item.dateAlimentation),
      montant: formatMoney(item.montant),
      type: getAlimentationType(item.typeAlimentation).label,
      banque: getAlimentationBankName(item) || "",
      reference: getAlimentationReference(item) || "",
      statut: item.statut || "",
      observations: item.observations || "",
    };

    if (field === "all") {
      return Object.values(values).join(" ");
    }

    return values[field] || "";
  };

  const filteredAlimentations = useMemo(() => {
    const term = normalizeSearch(alimentationSearchTerm);
    if (!term) {
      return detailAlimentations;
    }

    return detailAlimentations.filter((item) =>
      normalizeSearch(getAlimentationFieldValue(item, alimentationSearchField)).includes(term)
    );
  }, [alimentationSearchField, alimentationSearchTerm, detailAlimentations]);

  const detailRetraits = useMemo(() => {
    if (activeCaisse?.retraits && activeCaisse.retraits.length > 0) {
      return activeCaisse.retraits;
    }

    return (activeCaisse?.alimentations ?? [])
      .filter(
        (item) =>
          item.typeAlimentation === "retrait_caisse" || Number(item.montant || 0) < 0
      )
      .map((item) => ({
        id: `manuel-${item.id}`,
        retraitId: item.id,
        typeRetrait: "retrait_manuel",
        sourceType: "manuel",
        sourceId: item.id,
        montant: Math.abs(Number(item.montant || 0)),
        dateOperation: item.dateAlimentation,
        statut: item.statut,
        reference: item.referenceTransaction || null,
        referenceInterne: null,
        sourceLabel: "Sortie manuelle",
        sourceRoute: null,
        observations: item.observations || null,
        demande: null,
        salaire: null,
        demandeur: null,
      }));
  }, [activeCaisse]);

  const getRetraitFieldValue = (
    item: CaisseRetrait,
    field: "all" | "date" | "montant" | "type" | "source" | "reference" | "statut" | "observations"
  ) => {
    const values: Record<string, string> = {
      date: formatDateTime(item.dateOperation),
      montant: formatMoney(item.montant),
      type: getRetraitType(item.typeRetrait).label,
      source: item.sourceLabel || "",
      reference: item.reference || item.referenceInterne || "",
      statut: item.statut || "",
      observations: item.observations || "",
    };

    if (field === "all") {
      return Object.values(values).join(" ");
    }

    return values[field] || "";
  };

  const filteredRetraits = useMemo(() => {
    const typedItems =
      retraitFilter === "all"
        ? detailRetraits
        : detailRetraits.filter((item) => item.typeRetrait === retraitFilter);

    const term = normalizeSearch(retraitSearchTerm);
    if (!term) {
      return typedItems;
    }

    return typedItems.filter((item) =>
      normalizeSearch(getRetraitFieldValue(item, retraitSearchField)).includes(term)
    );
  }, [detailRetraits, retraitFilter, retraitSearchField, retraitSearchTerm]);

  const retraitFilterOptions = useMemo(
    () => [
      { value: "all", label: `Toutes les sorties (${detailRetraits.length})` },
      {
        value: "retrait_manuel",
        label: `Manuelles (${detailRetraits.filter((item) => item.typeRetrait === "retrait_manuel").length})`,
      },
      {
        value: "paiement_besoin",
        label: `Besoins (${detailRetraits.filter((item) => item.typeRetrait === "paiement_besoin").length})`,
      },
      {
        value: "paiement_salaire",
        label: `Salaires (${detailRetraits.filter((item) => item.typeRetrait === "paiement_salaire").length})`,
      },
    ],
    [detailRetraits]
  );

  const alimentationSearchOptions = [
    { value: "all", label: "Tous les champs" },
    { value: "date", label: "Date" },
    { value: "montant", label: "Montant" },
    { value: "type", label: "Canal" },
    { value: "banque", label: "Banque" },
    { value: "reference", label: "Référence" },
    { value: "statut", label: "Statut" },
    { value: "observations", label: "Observations" },
  ];

  const retraitSearchOptions = [
    { value: "all", label: "Tous les champs" },
    { value: "date", label: "Date" },
    { value: "montant", label: "Montant" },
    { value: "type", label: "Catégorie" },
    { value: "source", label: "Source" },
    { value: "reference", label: "Référence" },
    { value: "statut", label: "Statut" },
    { value: "observations", label: "Observations" },
  ];

  const hasRetraitSource = (retrait: CaisseRetrait) =>
    (retrait.sourceType === "demande" && Boolean(retrait.demandeId)) ||
    (retrait.sourceType === "salaire" && Boolean(retrait.demandeurId));

  const openRetraitSource = (retrait: CaisseRetrait) => {
    if (retrait.sourceType === "demande" && retrait.demandeId) {
      navigate("/finance/besoins", {
        state: { focusDemandeId: retrait.demandeId },
      });
      return;
    }

    if (retrait.sourceType === "salaire" && retrait.demandeurId) {
      navigate("/finance/salaires", {
        state: {
          focusEmployeId: retrait.demandeurId,
          focusSalaireId: retrait.salaireId || null,
        },
      });
    }
  };

  const openCreateModal = () => {
    setEditingCaisse(null);
    form.resetFields();
    form.setFieldsValue({ statut: "ouverte", soldeInitial: 0, responsable: "", observations: "" });
    setModalOpen(true);
  };

  const openEditModal = (record: Caisse) => {
    setEditingCaisse(record);
    form.setFieldsValue({
      nom: record.nom,
      statut: record.statut ?? "ouverte",
      responsable: record.responsable ?? "",
      observations: record.observations ?? "",
    });
    setModalOpen(true);
  };

  const openDetails = (record: Caisse) => {
    setSelectedCaisse(record);
    setRetraitFilter("all");
    setAlimentationSearchField("all");
    setAlimentationSearchTerm("");
    setRetraitSearchField("all");
    setRetraitSearchTerm("");
  };

  const returnToList = () => {
    setSelectedCaisse(null);
    setRetraitFilter("all");
    setAlimentationSearchField("all");
    setAlimentationSearchTerm("");
    setRetraitSearchField("all");
    setRetraitSearchTerm("");
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingCaisse(null);
    form.resetFields();
  };

  const handleSubmit = async (values: any) => {
    try {
      if (editingCaisse) {
        const payload = {
          nom: values.nom?.trim(),
          statut: values.statut,
          responsable: values.responsable?.trim() || undefined,
          observations: values.observations?.trim() || undefined,
        };
        await updateCaisse({ id: editingCaisse.id, data: payload }).unwrap();
        message.success("Caisse mise à jour");
      } else {
        const payload = {
          nom: values.nom?.trim(),
          soldeInitial: Number(values.soldeInitial || 0),
          statut: values.statut ?? "ouverte",
          responsable: values.responsable?.trim() || undefined,
          observations: values.observations?.trim() || undefined,
        };
        await createCaisse(payload).unwrap();
        message.success("Caisse créée");
      }

      closeModal();
      refetch();
    } catch (error: any) {
      const errMsg =
        error?.data?.message ||
        error?.error ||
        "Opération impossible, vérifiez les données.";
      message.error(errMsg);
    }
  };

  const caisseColumns: ColumnsType<Caisse> = [
    {
      title: "Caisse",
      key: "nom",
      render: (_value, record) => (
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 via-cyan-500 to-slate-700 text-white shadow-md">
            <WalletOutlined />
          </div>
          <div className="min-w-0">
            <Text strong className="!block !text-slate-900">
              {record.nom}
            </Text>
            <Text type="secondary" className="!block truncate">
              {record.responsable || "Responsable à définir"}
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: "Situation",
      key: "soldes",
      render: (_value, record) => (
        <div className="space-y-1">
          <Text strong className="!block !text-slate-900">
            Solde actuel: {formatMoney(record.soldeActuel)}
          </Text>
          <Text type="secondary" className="!block">
            Ouverture: {formatMoney(record.soldeInitial)}
          </Text>
        </div>
      ),
    },
    {
      title: "Activité",
      key: "activite",
      render: (_value, record) => (
        <div className="space-y-1">
          <Text className="!block !text-slate-700">
            Entrées: {record.nombreAlimentations ?? 0}
          </Text>
          <Text type="secondary" className="!block">
            Sorties cumulées: {formatMoney(record.montantDeclasse)}
          </Text>
        </div>
      ),
    },
    {
      title: "Statut",
      dataIndex: "statut",
      key: "statut",
      width: 130,
      render: (value: string) => (
        <Tag color={getStatutColor(value)}>{getStatutLabel(value)}</Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 170,
      render: (_value, record) => (
        <Space>
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => openDetails(record)}
          >
            Ouvrir
          </Button>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEditModal(record)}
          >
            Modifier
          </Button>
        </Space>
      ),
    },
  ];

  const alimentationColumns: ColumnsType<CaisseAlimentation> = [
    {
      title: "Date",
      dataIndex: "dateAlimentation",
      key: "dateAlimentation",
      render: (value) => formatDate(value),
    },
    {
      title: "Montant",
      dataIndex: "montant",
      key: "montant",
      render: (value) => (
        <span className="font-semibold text-emerald-600">{formatMoney(value)}</span>
      ),
    },
    {
      title: "Canal",
      dataIndex: "typeAlimentation",
      key: "typeAlimentation",
      render: (value) => {
        const item = getAlimentationType(value);
        return <Tag color={item.color}>{item.label}</Tag>;
      },
    },
    {
      title: "Banque",
      key: "banque",
      render: (_value, record) => getAlimentationBankName(record) || "—",
    },
    {
      title: "Référence",
      key: "reference",
      render: (_value, record) => getAlimentationReference(record) || "—",
    },
    {
      title: "Statut",
      dataIndex: "statut",
      key: "statut",
      render: (value) => (
        <Tag color={transactionStatusColor[value || ""] || "default"}>
          {value || "—"}
        </Tag>
      ),
    },
    {
      title: "Observations",
      dataIndex: "observations",
      key: "observations",
      render: (value) =>
        value ? (
          <span className="inline-block max-w-[220px] truncate text-slate-600" title={value}>
            {value}
          </span>
        ) : (
          "—"
        ),
    },
  ];

  const retraitColumns: ColumnsType<CaisseRetrait> = [
    {
      title: "Date",
      dataIndex: "dateOperation",
      key: "dateOperation",
      render: (value) => formatDateTime(value),
    },
    {
      title: "Montant",
      dataIndex: "montant",
      key: "montant",
      render: (value) => (
        <span className="font-semibold text-rose-600">{formatMoney(value)}</span>
      ),
    },
    {
      title: "Catégorie",
      dataIndex: "typeRetrait",
      key: "typeRetrait",
      render: (value) => {
        const item = getRetraitType(value);
        return <Tag color={item.color}>{item.label}</Tag>;
      },
    },
    {
      title: "Source",
      key: "sourceLabel",
      render: (_value, record) =>
        hasRetraitSource(record) ? (
          <Button
            type="link"
            style={{ padding: 0 }}
            onClick={(event) => {
              event.stopPropagation();
              openRetraitSource(record);
            }}
          >
            {record.sourceLabel || "Voir la source"}
          </Button>
        ) : (
          <Text type="secondary">{record.sourceLabel || "Sans source liée"}</Text>
        ),
    },
    {
      title: "Statut",
      dataIndex: "statut",
      key: "statut",
      render: (value) => (
        <Tag color={transactionStatusColor[value || ""] || "default"}>
          {value || "—"}
        </Tag>
      ),
    },
    {
      title: "Référence",
      key: "reference",
      render: (_value, record) => record.reference || record.referenceInterne || "—",
    },
    {
      title: "Observations",
      dataIndex: "observations",
      key: "observations",
      render: (value) =>
        value ? (
          <span className="inline-block max-w-[220px] truncate text-slate-600" title={value}>
            {value}
          </span>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-6 p-6">
      {!selectedCaisse ? (
        <>
          <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 px-5 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)]">
            <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-2xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur">
                  <AccountBookOutlined />
                  Trésorerie
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  Gestion des caisses
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Vue claire des caisses, du niveau de trésorerie, des responsables et de
                  l&apos;activité financière, avec une lecture plus nette et plus professionnelle.
                </p>
              </div>

              <span className="text-xs font-medium text-slate-200/80">
                {listMetrics.visibleCount} visible{listMetrics.visibleCount > 1 ? "s" : ""}
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Caisses visibles
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {listMetrics.visibleCount}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Total enregistré: {data?.total ?? 0}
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
                    Trésorerie disponible
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(listMetrics.totalSolde)}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Solde d&apos;ouverture: {formatMoney(listMetrics.totalOuverture)}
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
                    Caisses ouvertes
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {listMetrics.openCount}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Disponibles pour les opérations courantes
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
                    Caisses à surveiller
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {listMetrics.monitoredCount}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Fermées ou suspendues
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
                  <BankOutlined />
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
                      Répertoire des caisses
                    </span>
                    <span className="block text-xs font-medium text-slate-500">
                      Vue synthétique avec ouverture rapide de chaque caisse dans une page dédiée.
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Input
                      prefix={<SearchOutlined />}
                      placeholder="Rechercher une caisse, un responsable ou un statut"
                      allowClear
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-full sm:w-[320px]"
                    />
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {listMetrics.visibleCount} visible{listMetrics.visibleCount > 1 ? "s" : ""}
                    </span>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={openCreateModal}
                      className={gradientActionButtonClass}
                    >
                      Nouvelle caisse
                    </Button>
                  </div>
                </div>
              </div>
            }
          >
            <Table
              rowKey="id"
              dataSource={filteredCaisses}
              columns={caisseColumns}
              loading={isFetching}
              pagination={{ pageSize: 8 }}
              className={tableClassName}
              rowClassName={(_, index) =>
                index % 2 === 0 ? "bg-white" : "bg-slate-50/40"
              }
              locale={{
                emptyText: (
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      Aucune caisse trouvée
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ajuste la recherche ou crée une nouvelle caisse.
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
                  <WalletOutlined />
                  Espace caisse
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  {activeCaisse?.nom || "Caisse"}
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Vue détaillée de la caisse avec les informations générales, les entrées de fonds,
                  les sorties et les liens de navigation vers les pièces liées.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Tag color={getStatutColor(activeCaisse?.statut)}>
                    {getStatutLabel(activeCaisse?.statut)}
                  </Tag>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">
                    Responsable: {activeCaisse?.responsable || "À définir"}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">
                    Créée le: {formatDate(activeCaisse?.createdAt)}
                  </span>
                </div>
              </div>

              <Space wrap>
                <Button
                  icon={<ArrowLeftOutlined />}
                  onClick={returnToList}
                  className={darkGlassButtonClass}
                >
                  Retour aux caisses
                </Button>
                <Button
                  icon={<EditOutlined />}
                  onClick={() => activeCaisse && openEditModal(activeCaisse)}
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
                    Solde actuel
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(activeCaisse?.soldeActuel)}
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
                    Solde d&apos;ouverture
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(activeCaisse?.soldeInitial)}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <NumberOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Entrées cumulées
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(activeCaisse?.montantTotal)}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {detailAlimentations.length} opération(s) d&apos;entrée
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                  <ArrowDownOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Sorties cumulées
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(activeCaisse?.montantDeclasse)}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {detailRetraits.length} opération(s) de sortie
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">
                  <ArrowUpOutlined />
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
            <Card
              className={`border-0 ${surfaceCardClass}`}
              loading={detailLoading}
              title={
                <div>
                  <span className="block text-base font-semibold text-slate-900">
                    Informations générales
                  </span>
                  <span className="block text-xs font-medium text-slate-500">
                    Identité de la caisse, responsable et paramètres principaux.
                  </span>
                </div>
              }
            >
              <Descriptions column={1} bordered size="small" labelStyle={{ width: "38%", fontWeight: 600 }}>
                <Descriptions.Item label={<Space><WalletOutlined /> Caisse</Space>}>
                  {activeCaisse?.nom || "—"}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><UserOutlined /> Responsable</Space>}>
                  {activeCaisse?.responsable || "—"}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><SafetyOutlined /> Statut</Space>}>
                  <Tag color={getStatutColor(activeCaisse?.statut)}>
                    {getStatutLabel(activeCaisse?.statut)}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label={<Space><CalendarOutlined /> Créée le</Space>}>
                  {formatDate(activeCaisse?.createdAt)}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><ArrowDownOutlined /> Nombre d&apos;entrées</Space>}>
                  {detailAlimentations.length}
                </Descriptions.Item>
                <Descriptions.Item label={<Space><ArrowUpOutlined /> Nombre de sorties</Space>}>
                  {detailRetraits.length}
                </Descriptions.Item>
              </Descriptions>
            </Card>

            <Card
              className={`border-0 ${surfaceCardClass}`}
              loading={detailLoading}
              title={
                <div>
                  <span className="block text-base font-semibold text-slate-900">
                    Notes et repères
                  </span>
                  <span className="block text-xs font-medium text-slate-500">
                    Observations internes et éléments utiles au pilotage rapide.
                  </span>
                </div>
              }
            >
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Observation interne
                  </p>
                  <p className="mt-3 text-sm leading-6 text-slate-700">
                    {activeCaisse?.observations || "Aucune observation saisie pour cette caisse."}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Dernière vue
                    </p>
                    <p className="mt-2 font-semibold text-slate-900">
                      {detailLoading ? "Chargement..." : "Données à jour"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Type de suivi
                    </p>
                    <p className="mt-2 font-semibold text-slate-900">
                      Historique des entrées et sorties
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <Card
            className={`border-0 ${surfaceCardClass}`}
            loading={detailLoading}
            title={
              <div>
                <span className="block text-base font-semibold text-slate-900">
                  Entrées de caisse
                </span>
                <span className="block text-xs font-medium text-slate-500">
                  Historique des versements, dépôts et autres alimentations de la caisse.
                </span>
              </div>
            }
            extra={
              <Space wrap>
                <Select
                  value={alimentationSearchField}
                  onChange={(value) => setAlimentationSearchField(value)}
                  className="min-w-[180px]"
                  options={alimentationSearchOptions}
                />
                <Input
                  allowClear
                  value={alimentationSearchTerm}
                  onChange={(event) => setAlimentationSearchTerm(event.target.value)}
                  placeholder="Rechercher dans les entrées"
                  className="w-[220px]"
                />
              </Space>
            }
          >
            <Table
              rowKey="id"
              dataSource={filteredAlimentations}
              columns={alimentationColumns}
              loading={detailLoading}
              pagination={{ pageSize: 6 }}
              className={tableClassName}
              scroll={{ x: 980 }}
              locale={{
                emptyText: (
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      Aucune entrée trouvée
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Aucun mouvement d&apos;entrée ne correspond au filtre actuel.
                    </p>
                  </div>
                ),
              }}
            />
          </Card>

          <Card
            className={`border-0 ${surfaceCardClass}`}
            loading={detailLoading}
            title={
              <div>
                <span className="block text-base font-semibold text-slate-900">
                  Sorties de caisse
                </span>
                <span className="block text-xs font-medium text-slate-500">
                  Retraits manuels et paiements sortants reliés à cette caisse.
                </span>
              </div>
            }
            extra={
              <Space wrap>
                <Select
                  value={retraitFilter}
                  onChange={(value) => setRetraitFilter(value)}
                  className="min-w-[190px]"
                  options={retraitFilterOptions}
                />
                <Select
                  value={retraitSearchField}
                  onChange={(value) => setRetraitSearchField(value)}
                  className="min-w-[180px]"
                  options={retraitSearchOptions}
                />
                <Input
                  allowClear
                  value={retraitSearchTerm}
                  onChange={(event) => setRetraitSearchTerm(event.target.value)}
                  placeholder="Rechercher dans les sorties"
                  className="w-[220px]"
                />
              </Space>
            }
          >
            <Table
              rowKey="id"
              dataSource={filteredRetraits}
              columns={retraitColumns}
              loading={detailLoading}
              pagination={{ pageSize: 6 }}
              className={tableClassName}
              scroll={{ x: 980 }}
              locale={{
                emptyText: (
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      Aucune sortie trouvée
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Aucun retrait ne correspond au filtre ou à la recherche.
                    </p>
                  </div>
                ),
              }}
            />
          </Card>
        </>
      )}

      <Modal
        open={modalOpen}
        title={
          <ProfessionalFormModalTitle
            badge="Tresorerie"
            title={editingCaisse ? "Modifier la caisse" : "Nouvelle caisse"}
            description="Structure la caisse avec une saisie plus lisible pour le responsable, le statut, le solde de depart et les notes internes."
          />
        }
        onCancel={closeModal}
        footer={null}
        width={720}
        destroyOnClose
      >
        <Form
          layout="vertical"
          form={form}
          onFinish={handleSubmit}
          className="space-y-5"
          initialValues={{ statut: "ouverte", soldeInitial: 0 }}
        >
          <ProfessionalFormSection
            title="Identification de la caisse"
            description="Renseigne le nom visible de la caisse et, a la creation, son solde de depart pour cadrer l'ouverture."
          >
            <Form.Item
              label="Nom"
              name="nom"
              rules={[{ required: true, message: "Nom obligatoire" }]}
              extra="Utilise un nom simple et exploitable par l'equipe finance."
            >
              <Input
                placeholder="Ex: Caisse principale"
                size="large"
                className={proInputClassName}
              />
            </Form.Item>

            {!editingCaisse ? (
              <Form.Item
                label="Solde initial"
                name="soldeInitial"
                rules={[{ required: true, message: "Solde initial obligatoire" }]}
                extra="Ce montant servira de base de reference a l'ouverture."
              >
                <NumericInput
                  className="w-full"
                  min={0}
                  step={0.01}
                  precision={2}
                />
              </Form.Item>
            ) : null}
          </ProfessionalFormSection>

          <ProfessionalFormSection
            title="Responsabilite et statut"
            description="Precise qui pilote la caisse et si elle est ouverte, suspendue ou fermee."
          >
            <Form.Item
              label="Statut"
              name="statut"
              extra={editingCaisse ? "Le statut est modifiable uniquement sur une caisse existante." : "Le statut d'ouverture est fixe automatiquement a la creation."}
            >
              <Select
                className={proSelectClassName}
                size="large"
                options={[
                  { value: "ouverte", label: "Ouverte" },
                  { value: "fermee", label: "Fermee" },
                  { value: "suspendue", label: "Suspendue" },
                ]}
                disabled={!editingCaisse}
              />
            </Form.Item>

            <Form.Item
              label="Responsable"
              name="responsable"
              extra="Indique la personne responsable du suivi quotidien."
            >
              <Input
                placeholder="Nom du responsable"
                size="large"
                className={proInputClassName}
              />
            </Form.Item>
          </ProfessionalFormSection>

          <ProfessionalFormSection
            title="Notes internes"
            description="Ajoute les reperes utiles pour le suivi, les contraintes ou les precisions de fonctionnement."
          >
            <Form.Item label="Observations" name="observations">
              <Input.TextArea
                rows={4}
                placeholder="Notes internes"
                className={proTextAreaClassName}
              />
            </Form.Item>
          </ProfessionalFormSection>

          {editingCaisse ? (
            <ProfessionalFormNotice tone="info">
              La modification conserve l'historique des mouvements deja lies a cette caisse. Ajuste surtout le pilotage et les informations de reference.
            </ProfessionalFormNotice>
          ) : null}

          <ProfessionalFormActions>
            <Button onClick={closeModal}>Annuler</Button>
            <Button type="primary" htmlType="submit" loading={creating || updating} className={gradientActionButtonClass}>
              {editingCaisse ? "Mettre a jour" : "Enregistrer"}
            </Button>
          </ProfessionalFormActions>
        </Form>
      </Modal>
    </div>
  );
};

export default CaissesPage;
