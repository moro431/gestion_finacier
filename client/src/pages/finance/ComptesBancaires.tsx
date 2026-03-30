import { useMemo, useState } from "react";
import {
  Button,
  Card,
  Checkbox,
  Col,
  Descriptions,
  Form,
  Input,
  Modal,
  Row,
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
  ArrowDownOutlined,
  ArrowLeftOutlined,
  ArrowUpOutlined,
  BankOutlined,
  ClockCircleOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
  SafetyOutlined,
  SwapOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { useGetBanquesQuery } from "../../redux/slices/banqueSlice";
import {
  CompteBancaire,
  useCreateCompteMutation,
  useGetComptesQuery,
  useUpdateCompteMutation,
} from "../../redux/slices/compteBancaireSlice";
import { useGetInvestisseursQuery } from "../../redux/slices/investisseurSlice";
import {
  MouvementCompte,
  useCreateMouvementMutation,
  useGetMouvementsByCompteQuery,
} from "../../redux/slices/mouvementCompteSlice";
import { useGetCaissesQuery } from "../../redux/slices/caisseSlice";

const { Title, Text } = Typography;

const statutColors: Record<string, string> = {
  actif: "green",
  suspendu: "orange",
  ferme: "red",
};

const investisseurFluxLabels: Record<string, string> = {
  apport: "Apport investisseur",
  retour: "Retour investisseur",
  neutre: "Flux neutre",
};

const investisseurFluxColors: Record<string, string> = {
  apport: "green",
  retour: "volcano",
  neutre: "default",
};

const formatMoney = (value: number | string | null | undefined) =>
  `${Number(value || 0).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} UM`;

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR");
};

const surfaceCardClass =
  "overflow-hidden rounded-[24px] border-0 shadow-[0_16px_40px_rgba(15,23,42,0.07)]";

const tableClassName =
  "[&_.ant-table]:bg-transparent [&_.ant-table-container]:!border-0 [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-slate-200 [&_.ant-table-thead>tr>th]:!bg-slate-100/80 [&_.ant-table-thead>tr>th]:!py-4 [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-[0.18em] [&_.ant-table-tbody>tr>td]:!border-slate-100 [&_.ant-table-tbody>tr>td]:!py-4";

const darkGlassButtonClass =
  "border-white/20 bg-white/10 text-white hover:!border-white/35 hover:!bg-white/15 hover:!text-white";

const gradientActionButtonClass =
  "h-12 rounded-xl border-0 bg-gradient-to-r from-emerald-500 via-emerald-600 to-cyan-600 text-sm font-semibold shadow-none";

const ComptesBancairesPage = () => {
  const { data: comptes = [], isFetching, refetch } = useGetComptesQuery();
  const { data: banquesResp } = useGetBanquesQuery();
  const banques: any[] = (banquesResp as any)?.banques ?? (banquesResp as any) ?? [];
  const { data: investisseursResp = [] } = useGetInvestisseursQuery();
  const investisseurs: any[] = investisseursResp as any;
  const { data: caissesResp, refetch: refetchCaisses } = useGetCaissesQuery();
  const caisses: any[] = (caissesResp as any)?.caisses ?? (caissesResp as any) ?? [];
  const activeBanques = useMemo(
    () => banques.filter((banque) => (banque.statut || "actif") === "actif"),
    [banques]
  );
  const activeInvestisseurs = useMemo(
    () => investisseurs.filter((investisseur) => (investisseur.statut || "actif") === "actif"),
    [investisseurs]
  );
  const openCaisses = useMemo(
    () => caisses.filter((caisse) => (caisse.statut || "ouverte") === "ouverte"),
    [caisses]
  );

  const [createCompte, { isLoading: creating }] = useCreateCompteMutation();
  const [updateCompte, { isLoading: updating }] = useUpdateCompteMutation();
  const [createMouvement, { isLoading: creatingMv }] = useCreateMouvementMutation();

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CompteBancaire | null>(null);
  const [selectedCompte, setSelectedCompte] = useState<CompteBancaire | null>(null);
  const [selectedMovement, setSelectedMovement] = useState<MouvementCompte | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [searchColumns, setSearchColumns] = useState<string[]>(["montant"]);
  const [tableFilters, setTableFilters] = useState<Record<string, unknown>>({});

  const [form] = Form.useForm();
  const [mvForm] = Form.useForm();

  const mouvementType = Form.useWatch("type", mvForm);
  const destinationType = Form.useWatch("destinationType", mvForm);
  const selectedCompteLockReason = selectedCompte
    ? (selectedCompte.statut || "actif") !== "actif"
      ? "Les mouvements sont bloques sur un compte suspendu ou ferme."
      : selectedCompte.investisseur?.statut &&
          selectedCompte.investisseur.statut !== "actif"
        ? "Les mouvements sont bloques tant que l'investisseur rattache reste inactif."
        : selectedCompte.banque?.statut && selectedCompte.banque.statut !== "actif"
          ? "Les mouvements sont bloques tant que la banque rattachee reste inactive ou suspendue."
          : null
    : null;
  const isSelectedCompteLocked = Boolean(selectedCompteLockReason);

  const mouvementsQuery = useGetMouvementsByCompteQuery(selectedCompte?.id ?? "", {
    skip: !selectedCompte,
  });

  const filteredComptes = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return comptes;
    return comptes.filter((compte) => {
      const banqueName = compte.banque?.nom || "";
      const investisseurName = compte.investisseur?.nom || "";
      return (
        compte.numeroCompte.toLowerCase().includes(term) ||
        banqueName.toLowerCase().includes(term) ||
        investisseurName.toLowerCase().includes(term)
      );
    });
  }, [comptes, search]);

  const accountMetrics = useMemo(() => {
    const totalBalance = comptes.reduce(
      (sum, compte) => sum + Number(compte.solde || 0),
      0
    );
    const activeCount = comptes.filter((compte) => compte.statut === "actif").length;
    const suspendedCount = comptes.filter((compte) => compte.statut === "suspendu").length;
    const linkedCount = comptes.filter((compte) => Boolean(compte.investisseurId)).length;
    const investorsCount = new Set(
      comptes.map((compte) => compte.investisseurId).filter(Boolean)
    ).size;

    return {
      totalBalance,
      activeCount,
      suspendedCount,
      investorsCount,
      linkedCount,
      unlinkedCount: comptes.length - linkedCount,
      displayedCount: filteredComptes.length,
    };
  }, [comptes, filteredComptes.length]);

  const accountColumns: ColumnsType<CompteBancaire> = [
    { title: "N° Compte", dataIndex: "numeroCompte", key: "numeroCompte" },
    {
      title: "Banque",
      dataIndex: ["banque", "nom"],
      key: "banque",
      render: (value) => (
        <Space>
          <BankOutlined /> {value || "-"}
        </Space>
      ),
    },
    {
      title: "Investisseur propriétaire",
      dataIndex: ["investisseur", "nom"],
      key: "investisseur",
      render: (value, record) =>
        value ? (
          <div className="space-y-1">
            <Text strong className="!block !text-slate-900">
              {value}
            </Text>
            <Text type="secondary" className="!block text-xs">
              {record.investisseur?.numero || "Source capital"}
            </Text>
          </div>
        ) : (
          <Tag color="red" className="rounded-full">
            Investisseur requis
          </Tag>
        ),
    },
    {
      title: "Solde",
      dataIndex: "solde",
      key: "solde",
      render: (value) => formatMoney(value),
    },
    {
      title: "Statut",
      dataIndex: "statut",
      key: "statut",
      render: (value) => (
        <Tag color={statutColors[value || "actif"] ?? "blue"}>
          {(value || "actif").toUpperCase()}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            icon={<WalletOutlined />}
            onClick={() => {
              setSelectedCompte(record);
              setSelectedMovement(null);
              mvForm.resetFields();
            }}
          >
            Mouvements
          </Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>
            Éditer
          </Button>
        </Space>
      ),
    },
  ];

  const movementColumns: ColumnsType<MouvementCompte> = [
    {
      title: "Type",
      dataIndex: "type",
      key: "type",
      render: (value) => (
        <Tag color={value === "ENTREE" ? "green" : "red"}>{value}</Tag>
      ),
      filters: [
        { text: "Entrée", value: "ENTREE" },
        { text: "Retrait", value: "RETRAIT" },
      ],
    },
    {
      title: "Montant",
      dataIndex: "montant",
      key: "montant",
      render: (value) => formatMoney(value),
    },
    {
      title: "Solde avant",
      dataIndex: "soldeAvant",
      key: "soldeAvant",
      render: (value) => (value !== undefined ? formatMoney(value) : "—"),
    },
    {
      title: "Solde après",
      dataIndex: "soldeApres",
      key: "soldeApres",
      render: (value) => (value !== undefined ? formatMoney(value) : "—"),
    },
    {
      title: "Date",
      dataIndex: "dateOperation",
      key: "dateOperation",
      render: (value) => formatDate(value),
    },
    {
      title: "Flux investisseur",
      dataIndex: "investisseurFluxType",
      key: "investisseurFluxType",
      render: (value: string | undefined) => (
        <Tag color={investisseurFluxColors[value || "neutre"] || "default"}>
          {investisseurFluxLabels[value || "neutre"] || value || "Flux neutre"}
        </Tag>
      ),
    },
  ];

  const defaultVisibleColumns = movementColumns
    .map((column) => String(column.key))
    .filter(Boolean);
  const [visibleColumns, setVisibleColumns] = useState<string[]>(defaultVisibleColumns);

  const filteredMovements = useMemo(() => {
    let data = mouvementsQuery.data ?? [];

    const typeFilter = tableFilters.type as string[] | undefined;
    if (typeFilter?.length) {
      data = data.filter((record) => typeFilter.includes(record.type));
    }

    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase();
      data = data.filter((record) =>
        searchColumns.some((column) => {
          if (column === "dateOperation") {
            return new Date(record.dateOperation).toLocaleDateString("fr-FR").includes(term);
          }

          const value = (record as unknown as Record<string, unknown>)[column];
          if (value === undefined || value === null) return false;
          return String(value).toLowerCase().includes(term);
        })
      );
    }

    return data;
  }, [mouvementsQuery.data, searchColumns, searchTerm, tableFilters.type]);

  const movementMetrics = useMemo(() => {
    const movements = mouvementsQuery.data ?? [];
    const totalIn = movements
      .filter((movement) => movement.type === "ENTREE")
      .reduce((sum, movement) => sum + Number(movement.montant || 0), 0);
    const totalOut = movements
      .filter((movement) => movement.type === "RETRAIT")
      .reduce((sum, movement) => sum + Number(movement.montant || 0), 0);
    const latestMovement = movements[0];

    return {
      total: movements.length,
      totalIn,
      totalOut,
      net: totalIn - totalOut,
      latestDate: latestMovement?.dateOperation || null,
    };
  }, [mouvementsQuery.data]);

  const openCreate = () => {
    if (activeBanques.length === 0) {
      message.error("Aucune banque active n'est disponible pour creer un compte.");
      return;
    }

    if (activeInvestisseurs.length === 0) {
      message.error(
        "Aucun investisseur actif n'est disponible. Cree d'abord l'investisseur de la société ou un investisseur externe."
      );
      return;
    }

    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ statut: "actif", solde: 0 });
    setModalOpen(true);
  };

  const openEdit = (record: CompteBancaire) => {
    setEditing(record);
    form.setFieldsValue({
      numeroCompte: record.numeroCompte,
      solde: Number(record.solde ?? 0),
      banqueId: record.banqueId,
      investisseurId: record.investisseurId || undefined,
      statut: record.statut ?? "actif",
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
      const basePayload = {
        numeroCompte: values.numeroCompte.trim(),
        statut: values.statut ?? "actif",
      };

      if (editing) {
        await updateCompte({ id: editing.id, data: basePayload }).unwrap();
        message.success("Compte mis à jour");
      } else {
        await createCompte({
          ...basePayload,
          solde: Number(values.solde ?? 0),
          banqueId: values.banqueId,
          investisseurId: values.investisseurId,
        }).unwrap();
        message.success("Compte créé");
      }
      closeModal();
      refetch();
    } catch (err: any) {
      message.error(err?.data?.message || err?.data?.errors?.[0]?.msg || "Erreur");
    }
  };

  const closeMovementView = () => {
    setSelectedCompte(null);
    setSelectedMovement(null);
    setSearchTerm("");
    setSearchColumns(["montant"]);
    setTableFilters({});
    mvForm.resetFields();
  };

  const submitMouvement = async () => {
    try {
      const values = await mvForm.validateFields();
      if (!selectedCompte) return;
      if (isSelectedCompteLocked) {
        message.error("Impossible d'enregistrer un mouvement sur un compte suspendu ou fermé");
        return;
      }

      const response = await createMouvement({
        ...values,
        compteId: selectedCompte.id,
      }).unwrap();

      message.success("Mouvement ajouté");

      setSelectedCompte((previous) =>
        previous ? { ...previous, solde: response.solde } : previous
      );
      setSelectedMovement(response.mouvement);

      await Promise.all([refetch(), mouvementsQuery.refetch()]);

      if (values.type === "RETRAIT" && values.destinationType === "caisse") {
        refetchCaisses();
      }

      mvForm.resetFields();
    } catch (err: any) {
      message.error(err?.data?.message || "Erreur sur le mouvement");
    }
  };

  return (
    <div className="space-y-6">
      {!selectedCompte ? (
        <>
          <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-900 px-5 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)]">
            <div className="pointer-events-none absolute -left-10 top-0 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur">
                  <BankOutlined />
                  Trésorerie bancaire
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  Comptes bancaires
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Suivi des comptes liés à un investisseur propriétaire, y compris les comptes
                  internes de la société, avec consultation rapide des soldes et accès direct au
                  traitement des mouvements.
                </p>
              </div>

              <span className="text-xs font-medium text-slate-200/80">
                {accountMetrics.displayedCount} affiché{accountMetrics.displayedCount > 1 ? "s" : ""}
              </span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Solde total
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(accountMetrics.totalBalance)}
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
                    Comptes actifs
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {accountMetrics.activeCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-cyan-50 p-3 text-cyan-700">
                  <SafetyOutlined />
                </div>
              </div>
            </div>
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Comptes rattachés
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {accountMetrics.linkedCount}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Investisseurs distincts: {accountMetrics.investorsCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-violet-50 p-3 text-violet-700">
                  <UserOutlined />
                </div>
              </div>
            </div>
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Comptes sans investisseur
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {accountMetrics.unlinkedCount}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {accountMetrics.suspendedCount} suspendu(s) | {accountMetrics.displayedCount} affiché(s)
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
                  <BankOutlined />
                </div>
              </div>
            </div>
          </div>

          <Card
            className={surfaceCardClass}
            title={
              <div className="flex flex-col gap-4 py-1">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex flex-col gap-1">
                    <span className="text-base font-semibold text-slate-900">
                      Portefeuille des comptes
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      Clique sur "Mouvements" pour entrer dans l’espace de traitement du compte.
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Input.Search
                      placeholder="Rechercher un compte, une banque ou un investisseur"
                      allowClear
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      className="w-full sm:w-[320px]"
                    />
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {accountMetrics.displayedCount} affiché{accountMetrics.displayedCount > 1 ? "s" : ""}
                    </span>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={openCreate}
                      className={gradientActionButtonClass}
                    >
                      Nouveau compte
                    </Button>
                  </div>
                </div>
              </div>
            }
          >
            <Table
              dataSource={filteredComptes}
              rowKey="id"
              loading={isFetching}
              pagination={{ pageSize: 8 }}
              columns={accountColumns}
              className={tableClassName}
              rowClassName={(_, index) =>
                index % 2 === 0 ? "bg-white" : "bg-slate-50/40"
              }
            />
          </Card>
        </>
      ) : (
        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-900 px-5 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)]">
            <div className="pointer-events-none absolute -right-10 top-0 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="max-w-3xl">
                <Space className="mb-2">
                  <Button
                    icon={<ArrowLeftOutlined />}
                    onClick={closeMovementView}
                    className={darkGlassButtonClass}
                  >
                    Retour à la liste des comptes
                  </Button>
                </Space>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  Traitement des mouvements
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Tu es dans l’espace dédié au compte <span className="font-semibold text-white">{selectedCompte.numeroCompte}</span>.
                  Saisis d’abord le mouvement, puis contrôle l’historique juste en dessous avant
                  de revenir à la liste générale.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[360px]">
                <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-4 backdrop-blur">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-300">
                    Banque
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    {selectedCompte.banque?.nom || "-"}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-4 backdrop-blur">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-300">
                    Propriété
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    {selectedCompte.investisseur?.nom || "Investisseur requis"}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-4 backdrop-blur">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-100">
                    Solde actuel
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-white">
                    {formatMoney(selectedCompte.solde)}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-4 backdrop-blur">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-300">
                    Statut
                  </p>
                  <div className="mt-2">
                    <Tag color={statutColors[selectedCompte.statut || "actif"] ?? "blue"}>
                      {(selectedCompte.statut || "actif").toUpperCase()}
                    </Tag>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-3 border-t border-white/10 pt-5 text-sm text-slate-200 sm:grid-cols-3">
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                  Numéro de compte
                </span>
                <span className="mt-2 block font-medium text-white">
                  {selectedCompte.numeroCompte}
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                  Créé le
                </span>
                <span className="mt-2 block font-medium text-white">
                  {formatDate(selectedCompte.createdAt)}
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                  Mode d’usage
                </span>
                <span className="mt-2 block font-medium text-white">
                  Saisie en haut, contrôle historique ensuite
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Entrées cumulées
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(movementMetrics.totalIn)}
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                  <ArrowUpOutlined />
                </div>
              </div>
            </div>
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Retraits cumulés
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(movementMetrics.totalOut)}
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">
                  <ArrowDownOutlined />
                </div>
              </div>
            </div>
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Solde net historique
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(movementMetrics.net)}
                  </p>
                </div>
                <div className="rounded-2xl bg-cyan-50 p-3 text-cyan-700">
                  <SwapOutlined />
                </div>
              </div>
            </div>
            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Dernière opération
                  </p>
                  <p className="mt-2 text-base font-semibold text-slate-950">
                    {movementMetrics.latestDate ? formatDate(movementMetrics.latestDate) : "Aucune"}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {movementMetrics.total} mouvement(s) au total
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
                  <ClockCircleOutlined />
                </div>
              </div>
            </div>
          </div>

          <Card
            className={surfaceCardClass}
            title={
              <div className="flex flex-col gap-1 py-1">
                <span className="text-base font-semibold text-slate-900">Nouveau mouvement</span>
                <span className="text-xs font-medium text-slate-500">
                  Enregistre l’opération sur ce compte avant de vérifier le résultat dans l’historique.
                </span>
              </div>
            }
          >
            <div className="rounded-[22px] border border-slate-200 bg-slate-50/80 p-4 sm:p-6">
              <Form layout="vertical" form={mvForm} onFinish={submitMouvement} className="space-y-5">
                {isSelectedCompteLocked ? (
                  <ProfessionalFormNotice tone="warning">
                    {selectedCompteLockReason}
                  </ProfessionalFormNotice>
                ) : null}

                <ProfessionalFormSection
                  title="Contexte du mouvement"
                  description="Verifie rapidement le compte cible, la banque support et le solde disponible avant de saisir l'operation."
                >
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Compte cible
                      </p>
                      <p className="mt-2 font-semibold text-slate-900">
                        {selectedCompte.numeroCompte}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Banque
                      </p>
                      <p className="mt-2 font-semibold text-slate-900">
                        {selectedCompte.banque?.nom || "-"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 shadow-sm">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-700">
                        Solde disponible
                      </p>
                      <p className="mt-2 font-semibold text-emerald-900">
                        {formatMoney(selectedCompte.solde)}
                      </p>
                    </div>
                  </div>
                </ProfessionalFormSection>

                <ProfessionalFormSection
                  title="Saisie du mouvement"
                  description="Choisis le type d'operation, le montant et le circuit de sortie si le mouvement correspond a un retrait."
                >
                  <Row gutter={12}>
                    <Col xs={24} md={12}>
                      <Form.Item
                        name="type"
                        label="Type de mouvement"
                        rules={[{ required: true, message: "Type obligatoire" }]}
                        extra="Entree pour alimenter le compte, retrait pour une sortie."
                      >
                        <Select
                          disabled={isSelectedCompteLocked}
                          className={proSelectClassName}
                          size="large"
                          options={[
                            { value: "ENTREE", label: "Entree" },
                            { value: "RETRAIT", label: "Retrait" },
                          ]}
                          onChange={(value) => {
                            if (value === "ENTREE") {
                              mvForm.setFieldsValue({
                                destinationType: undefined,
                                caisseId: undefined,
                                destinataireNom: undefined,
                                destinataireContact: undefined,
                                investisseurFluxType: undefined,
                              });
                              return;
                            }

                            mvForm.setFieldsValue({
                              investisseurFluxType:
                                mvForm.getFieldValue("destinationType") === "personne"
                                  ? "retour"
                                  : "neutre",
                            });
                          }}
                          suffixIcon={<SwapOutlined />}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item
                        name="montant"
                        label="Montant"
                        rules={[{ required: true, message: "Montant obligatoire" }]}
                        extra="Saisis le montant exact de l'operation en ouguiya."
                      >
                        <NumericInput
                          className="w-full"
                          min={0.01}
                          prefix="UM"
                          step={1000}
                          disabled={isSelectedCompteLocked}
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  {mouvementType === "RETRAIT" ? (
                    <Row gutter={12}>
                      <Col xs={24} md={12}>
                        <Form.Item
                          name="destinationType"
                          label="Destination du retrait"
                          rules={[{ required: true, message: "Destination obligatoire" }]}
                        >
                          <Select
                            disabled={isSelectedCompteLocked}
                            className={proSelectClassName}
                            size="large"
                            options={[
                              { value: "personne", label: "Personne" },
                              { value: "caisse", label: "Caisse" },
                            ]}
                            onChange={(value) => {
                              if (value === "personne") {
                                mvForm.setFieldsValue({
                                  investisseurFluxType: "retour",
                                  destinataireNom:
                                    selectedCompte?.investisseur?.nom || mvForm.getFieldValue("destinataireNom"),
                                  destinataireContact:
                                    selectedCompte?.investisseur?.numero ||
                                    mvForm.getFieldValue("destinataireContact"),
                                  caisseId: undefined,
                                });
                                return;
                              }

                              mvForm.setFieldsValue({
                                investisseurFluxType: "neutre",
                                destinataireNom: undefined,
                                destinataireContact: undefined,
                              });
                            }}
                          />
                        </Form.Item>
                      </Col>
                      {destinationType === "caisse" ? (
                        <Col xs={24} md={12}>
                          <Form.Item
                            name="caisseId"
                            label="Choisir la caisse"
                            rules={[{ required: true, message: "Caisse requise" }]}
                            extra="La sortie sera rattachee a la caisse selectionnee."
                          >
                            <Select
                              disabled={isSelectedCompteLocked}
                              className={proSelectClassName}
                              size="large"
                              placeholder="Selectionner la caisse"
                              options={openCaisses.map((caisse: any) => ({
                                value: caisse.id,
                                label: caisse.nom,
                              }))}
                            />
                          </Form.Item>
                        </Col>
                      ) : null}
                    </Row>
                  ) : null}

                  {selectedCompte?.investisseur ? (
                    <Form.Item
                      name="investisseurFluxType"
                      label="Impact investisseur"
                      rules={[
                        ({ getFieldValue }) => ({
                          validator(_, value) {
                            if (getFieldValue("type") !== "ENTREE") {
                              return Promise.resolve();
                            }

                            if (value === "apport" || value === "neutre") {
                              return Promise.resolve();
                            }

                            return Promise.reject(
                              new Error("Choisis si cette entree est un apport ou une entree neutre")
                            );
                          },
                        }),
                      ]}
                      extra={
                        mouvementType === "ENTREE"
                          ? "Choisis explicitement entre apport et entree neutre."
                          : destinationType === "personne"
                            ? "Toute sortie vers une personne sur ce compte est consideree comme un retour investisseur."
                            : "Les transferts vers une caisse restent neutres pour l'investissement."
                      }
                    >
                      <Select
                        disabled={
                          isSelectedCompteLocked ||
                          !mouvementType ||
                          (mouvementType === "RETRAIT" &&
                            (destinationType === "caisse" || destinationType === "personne"))
                        }
                        className={proSelectClassName}
                        size="large"
                        options={
                          mouvementType === "ENTREE"
                            ? [
                                { value: "apport", label: "Apport investisseur" },
                                { value: "neutre", label: "Entree neutre" },
                              ]
                            : [
                                { value: "retour", label: "Retour investisseur" },
                              ]
                        }
                      />
                    </Form.Item>
                  ) : null}

                  {mouvementType === "RETRAIT" && destinationType === "personne" ? (
                    <Row gutter={12}>
                      <Col xs={24} md={12}>
                        <Form.Item
                          name="destinataireNom"
                          label="Nom du beneficiaire"
                          rules={[{ required: true, message: "Nom requis" }]}
                        >
                          <Input
                            placeholder="Nom et prenom"
                            disabled={isSelectedCompteLocked}
                            size="large"
                            className={proInputClassName}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={12}>
                        <Form.Item
                          name="destinataireContact"
                          label="Contact"
                          extra="Téléphone du bénéficiaire si disponible."
                        >
                          <Input
                            placeholder="Téléphone"
                            disabled={isSelectedCompteLocked}
                            size="large"
                            className={proInputClassName}
                          />
                        </Form.Item>
                      </Col>
                    </Row>
                  ) : null}

                  <Form.Item
                    name="description"
                    label="Description"
                    extra="Ajoute un motif clair pour faciliter le controle et l'audit du mouvement."
                  >
                    <Input.TextArea
                      rows={4}
                      placeholder="Motif du mouvement"
                      disabled={isSelectedCompteLocked}
                      className={proTextAreaClassName}
                    />
                  </Form.Item>
                </ProfessionalFormSection>

                <ProfessionalFormActions>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={creatingMv}
                    disabled={isSelectedCompteLocked}
                    className={`${gradientActionButtonClass} min-w-[220px]`}
                  >
                    Enregistrer le mouvement
                  </Button>
                </ProfessionalFormActions>
              </Form>
            </div>
          </Card>

          <Card
            className={surfaceCardClass}
            title={
              <div className="flex flex-col gap-1 py-1">
                <span className="text-base font-semibold text-slate-900">
                  Historique des mouvements
                </span>
                <span className="text-xs font-medium text-slate-500">
                  Vérifie le résultat des opérations et ouvre les détails du mouvement sélectionné.
                </span>
              </div>
            }
          >
            <div className="space-y-4">
              <div className="grid gap-3 rounded-[22px] border border-slate-200 bg-slate-50/80 p-4 sm:grid-cols-[minmax(0,260px)_1fr] sm:items-start">
                <Input.Search
                  placeholder="Rechercher..."
                  allowClear
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
                <div className="space-y-3">
                  <Checkbox.Group
                    options={[
                      { label: "Montant", value: "montant" },
                      { label: "Date", value: "dateOperation" },
                    ]}
                    value={searchColumns}
                    onChange={(values) => setSearchColumns(values as string[])}
                  />
                  <Select
                    mode="multiple"
                    placeholder="Colonnes visibles"
                    value={visibleColumns}
                    onChange={setVisibleColumns}
                    style={{ width: "100%" }}
                    options={movementColumns.map((column) => ({
                      label: String(column.title),
                      value: String(column.key),
                    }))}
                  />
                </div>
              </div>

              <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
                <Table
                  size="small"
                  rowKey="id"
                  loading={mouvementsQuery.isFetching}
                  dataSource={filteredMovements}
                  pagination={{ pageSize: 6 }}
                  onChange={(_pagination, filters) =>
                    setTableFilters(filters as Record<string, unknown>)
                  }
                  columns={[
                    ...movementColumns
                      .filter((column) => visibleColumns.includes(String(column.key)))
                      .map((column) =>
                        column.key === "type"
                          ? { ...column, filteredValue: (tableFilters.type as string[]) || null }
                          : column
                      ),
                    {
                      title: "Actions",
                      key: "actions",
                      render: (_: unknown, record: MouvementCompte) => (
                        <Button
                          size="small"
                          icon={<EyeOutlined />}
                          onClick={() => setSelectedMovement(record)}
                        >
                          Détails
                        </Button>
                      ),
                    },
                  ]}
                  className={tableClassName}
                  rowClassName={(_, index) =>
                    index % 2 === 0 ? "bg-white" : "bg-slate-50/40"
                  }
                />
              </div>
            </div>
          </Card>

          {selectedMovement ? (
            <Card
              className={surfaceCardClass}
              title={
                <div className="flex flex-col gap-1 py-1">
                  <span className="text-base font-semibold text-slate-900">
                    Détails du mouvement sélectionné
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    Contrôle final du mouvement avant de retourner à la liste des comptes.
                  </span>
                </div>
              }
              extra={
                <Button type="link" onClick={() => setSelectedMovement(null)} className="!text-slate-500 hover:!text-emerald-700">
                  Masquer
                </Button>
              }
            >
              <Descriptions size="small" column={1} bordered className="overflow-hidden rounded-2xl">
                <Descriptions.Item label="Type">{selectedMovement.type}</Descriptions.Item>
                <Descriptions.Item label="Montant">
                  {formatMoney(selectedMovement.montant)}
                </Descriptions.Item>
                <Descriptions.Item label="Solde avant">
                  {selectedMovement.soldeAvant !== undefined
                    ? formatMoney(selectedMovement.soldeAvant)
                    : "—"}
                </Descriptions.Item>
                <Descriptions.Item label="Solde après">
                  {selectedMovement.soldeApres !== undefined
                    ? formatMoney(selectedMovement.soldeApres)
                    : "—"}
                </Descriptions.Item>
                <Descriptions.Item label="Variation">
                  {(() => {
                    const delta =
                      selectedMovement.type === "ENTREE"
                        ? +selectedMovement.montant
                        : -selectedMovement.montant;
                    const color = delta >= 0 ? "green" : "red";
                    const sign = delta >= 0 ? "+" : "";
                    return (
                      <Tag color={color}>{`${sign}${formatMoney(Math.abs(delta))}`}</Tag>
                    );
                  })()}
                </Descriptions.Item>
                <Descriptions.Item label="Date">
                  {new Date(selectedMovement.dateOperation).toLocaleString("fr-FR")}
                </Descriptions.Item>
                <Descriptions.Item label="Description">
                  {selectedMovement.description || "—"}
                </Descriptions.Item>
                <Descriptions.Item label="Flux investisseur">
                  <Tag
                    color={
                      investisseurFluxColors[selectedMovement.investisseurFluxType || "neutre"] ||
                      "default"
                    }
                  >
                    {investisseurFluxLabels[selectedMovement.investisseurFluxType || "neutre"] ||
                      selectedMovement.investisseurFluxType ||
                      "Flux neutre"}
                  </Tag>
                </Descriptions.Item>
                {selectedMovement.destinataireNom ? (
                  <Descriptions.Item label="Bénéficiaire">
                    {selectedMovement.destinataireNom}
                  </Descriptions.Item>
                ) : null}
                {selectedMovement.destinataireContact ? (
                  <Descriptions.Item label="Contact">
                    {selectedMovement.destinataireContact}
                  </Descriptions.Item>
                ) : null}
                {selectedMovement.caisse ? (
                  <Descriptions.Item label="Caisse">
                    {selectedMovement.caisse.nom}
                  </Descriptions.Item>
                ) : null}
              </Descriptions>
            </Card>
          ) : null}
        </div>
      )}

      <Modal
        title={
          <ProfessionalFormModalTitle
            badge="Tresorerie bancaire"
            title={editing ? "Modifier le compte" : "Nouveau compte bancaire"}
            description="Renseigne les informations de cadrage du compte avec une saisie plus claire, plus propre et plus facile a controler."
          />
        }
        open={modalOpen}
        onCancel={closeModal}
        footer={null}
        width={760}
        destroyOnClose
      >
        <Form layout="vertical" form={form} onFinish={handleSubmit} className="space-y-5">
          <ProfessionalFormSection
            title="Identification du compte"
            description="Definis le numero du compte et le solde de depart avant de le rattacher a sa banque et a son investisseur propriétaire."
          >
            <Form.Item
              name="numeroCompte"
              label="Numero de compte"
              rules={[{ required: true, message: "Numero obligatoire" }]}
              extra="Utilise le numero interne, le RIB ou l'identifiant attendu par l'equipe finance."
            >
              <Input
                placeholder="IBAN / RIB / numero interne"
                size="large"
                className={proInputClassName}
              />
            </Form.Item>

            <Form.Item
              name="solde"
              label="Solde initial"
              rules={editing ? [] : [{ required: true, message: "Solde obligatoire" }]}
              extra={editing ? "Le solde evolue uniquement via les mouvements." : "Saisis le montant de depart visible a l'ouverture du compte."}
            >
              <NumericInput
                min={0}
                className="w-full"
                prefix="UM"
                step={1000}
                disabled={Boolean(editing)}
              />
            </Form.Item>
          </ProfessionalFormSection>

          <ProfessionalFormSection
            title="Rattachement et gouvernance"
            description="Associe le compte a sa banque et selectionne toujours l'investisseur propriétaire. Pour les fonds propres de la société, choisis l'investisseur interne de la société."
          >
            <Row gutter={12}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="banqueId"
                  label="Banque"
                  rules={[{ required: true, message: "Banque obligatoire" }]}
                  extra={editing ? "La banque d'un compte existant ne peut pas etre modifiee." : undefined}
                >
                  <Select
                    disabled={Boolean(editing)}
                    className={proSelectClassName}
                    size="large"
                    placeholder="Choisir une banque"
                    options={activeBanques.map((banque: any) => ({
                      value: banque.id,
                      label: banque.nom,
                    }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="investisseurId"
                  label="Investisseur propriétaire"
                  rules={[{ required: true, message: "Investisseur obligatoire" }]}
                  extra={
                    editing
                      ? "Le rattachement financier n'est pas modifiable."
                      : activeInvestisseurs.length > 0
                        ? "Selectionne l'investisseur propriétaire. Pour un compte interne, choisis l'investisseur de la société."
                        : "Aucun investisseur actif disponible: crée d'abord l'investisseur de la société ou un investisseur externe."
                  }
                >
                  <Select
                    disabled={Boolean(editing)}
                    className={proSelectClassName}
                    size="large"
                    placeholder="Choisir l'investisseur propriétaire"
                    options={activeInvestisseurs.map((investisseur) => ({
                      value: investisseur.id,
                      label: investisseur.nom,
                    }))}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              name="statut"
              label="Statut"
              initialValue="actif"
              extra="Utilise suspendu ou ferme pour bloquer les nouvelles operations."
            >
              <Select
                className={proSelectClassName}
                size="large"
                options={[
                  { value: "actif", label: "Actif" },
                  { value: "suspendu", label: "Suspendu" },
                  { value: "ferme", label: "Ferme" },
                ]}
              />
            </Form.Item>
          </ProfessionalFormSection>

          {editing ? (
            <ProfessionalFormNotice tone="info">
              En mode modification, les rattachements sensibles restent verrouilles pour proteger l'historique financier deja enregistre.
            </ProfessionalFormNotice>
          ) : null}

          <ProfessionalFormActions>
            <Button onClick={closeModal}>Annuler</Button>
            <Button type="primary" htmlType="submit" loading={creating || updating} className={`${gradientActionButtonClass} min-w-[180px]`}>
              Enregistrer
            </Button>
          </ProfessionalFormActions>
        </Form>
      </Modal>
    </div>
  );
};

export default ComptesBancairesPage;
