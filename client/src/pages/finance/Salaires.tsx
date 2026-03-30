import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftOutlined,
  BankOutlined,
  EyeOutlined,
  PlusOutlined,
  SearchOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { useLocation } from "react-router-dom";
import {
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Empty,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  EmployeSalaireSummary,
  HistoriqueReport,
  PaiementSalaire,
  Salaire,
  useCreateSalaireMutation,
  useGetEmployeSalaireDetailQuery,
  useGetEmployesSalairesQuery,
  usePayerSalairesEmployeMutation,
} from "../../redux/slices/salaireSlice";
import { type Caisse, useGetCaissesQuery } from "../../redux/slices/caisseSlice";
import {
  type CompteBancaire,
  useGetComptesQuery,
} from "../../redux/slices/compteBancaireSlice";
import {
  type Cheque,
  useGetAvailableChequesQuery,
} from "../../redux/slices/chequeSlice";
import { useGetSitesQuery } from "../../redux/slices/stockSlice";
import NumericInput from "../../components/ui/NumericInput";

const { Title, Text } = Typography;

const surfaceCardClass =
  "overflow-hidden rounded-[24px] border-0 shadow-[0_16px_40px_rgba(15,23,42,0.07)]";

const tableClassName =
  "[&_.ant-table]:bg-transparent [&_.ant-table-container]:!border-0 [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-slate-200 [&_.ant-table-thead>tr>th]:!bg-slate-100/80 [&_.ant-table-thead>tr>th]:!py-4 [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-[0.18em] [&_.ant-table-tbody>tr>td]:!border-slate-100 [&_.ant-table-tbody>tr>td]:!py-4";

const whiteButtonClass =
  "rounded-full border-slate-200 bg-white text-slate-700 shadow-sm hover:!border-emerald-300 hover:!text-emerald-700";

const darkGlassButtonClass =
  "border-white/20 bg-white/10 text-white hover:!border-white/35 hover:!bg-white/15 hover:!text-white";

const gradientActionButtonClass =
  "rounded-full border-0 bg-gradient-to-r from-emerald-500 via-emerald-600 to-cyan-600 shadow-[0_16px_32px_rgba(5,150,105,0.28)]";

const currency = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatMoney = (value: number | string | null | undefined) =>
  `${currency.format(Number(value || 0))} UM`;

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

const buildSearchText = (...parts: Array<string | number | null | undefined>) =>
  parts
    .filter((part) => part !== null && part !== undefined && String(part).trim() !== "")
    .map((part) => String(part).toLowerCase())
    .join(" ");

const monthLabel = (mois: string) => {
  const [year, month] = mois.split("-");
  return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });
};

const toNumber = (value: number | string | null | undefined) => Number(value || 0);

const statutColor: Record<string, string> = {
  paye: "green",
  partiel: "orange",
  approuve: "blue",
  en_attente: "gold",
  brouillon: "default",
};

const employeStatutColor: Record<string, string> = {
  actif: "green",
  inactif: "volcano",
};

const methodOptions = [
  { value: "retrait_caisse", label: "Retrait caisse" },
  { value: "virement", label: "Virement" },
  { value: "cheque", label: "Cheque" },
  { value: "especes", label: "Especes" },
];

type PaymentMethod = "retrait_caisse" | "virement" | "cheque" | "especes";

interface CreateSalaryFormValues {
  mois: string;
  montantBrut: number;
  siteId?: string;
}

interface PaymentReportFormValue {
  sourceSalaireId?: string;
  cibleSalaireId?: string;
  montant?: number;
}

interface PaymentFormValues {
  methodePaiement?: PaymentMethod;
  caisseId?: string;
  compteId?: string;
  chequeId?: string;
  referencePaiement?: string;
  observations?: string;
  reports?: PaymentReportFormValue[];
}

const getSourceTypeForMethod = (
  methodePaiement?: PaymentMethod
): "caisse" | "compte" | "cheque" => {
  if (methodePaiement === "virement") return "compte";
  if (methodePaiement === "cheque") return "cheque";
  return "caisse";
};

const isPaymentMethod = (value?: string | null): value is PaymentMethod =>
  value === "retrait_caisse" ||
  value === "virement" ||
  value === "cheque" ||
  value === "especes";

const getPaiementSourceLabel = (record: PaiementSalaire) => {
  if (record.sourceType === "compte") {
    const banque = record.compte?.banque?.nom ? ` (${record.compte.banque.nom})` : "";
    return record.compte?.numeroCompte
      ? `Compte ${record.compte.numeroCompte}${banque}`
      : "Compte bancaire";
  }

  if (record.sourceType === "cheque") {
    const banque = record.cheque?.banque?.nom ? ` (${record.cheque.banque.nom})` : "";
    return record.cheque?.numeroCheque
      ? `Cheque ${record.cheque.numeroCheque}${banque}`
      : "Cheque";
  }

  return record.caisse?.nom || "Caisse";
};

const SalairesPage = () => {
  const location = useLocation();
  const { data, isFetching } = useGetEmployesSalairesQuery();
  const { data: caissesData } = useGetCaissesQuery();
  const { data: comptesData = [] } = useGetComptesQuery();
  const { data: availableChequesData } = useGetAvailableChequesQuery();
  const { data: sitesData } = useGetSitesQuery();
  const [createSalaire, { isLoading: creatingSalary }] = useCreateSalaireMutation();
  const [payerSalairesEmploye, { isLoading: paying }] = usePayerSalairesEmployeMutation();

  const [selectedEmploye, setSelectedEmploye] = useState<EmployeSalaireSummary | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [amountsBySalaire, setAmountsBySalaire] = useState<Record<string, number>>({});
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [salarySearch, setSalarySearch] = useState("");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [reportSearch, setReportSearch] = useState("");

  const [createForm] = Form.useForm<CreateSalaryFormValues>();
  const [paymentForm] = Form.useForm<PaymentFormValues>();
  const selectedMethodePaiement = Form.useWatch("methodePaiement", paymentForm) as
    | PaymentMethod
    | undefined;

  const { data: detail, isFetching: detailLoading } =
    useGetEmployeSalaireDetailQuery(selectedEmploye?.id || "", {
      skip: !selectedEmploye?.id,
    });

  const employes = useMemo(() => data?.employes ?? [], [data?.employes]);
  const focusEmployeId = (location.state as { focusEmployeId?: string } | null)?.focusEmployeId;
  const caisses = useMemo(
    () =>
      (caissesData?.caisses ?? []).filter(
        (caisse: Caisse) => !["fermee", "suspendue"].includes(caisse.statut || "")
      ),
    [caissesData?.caisses]
  );
  const comptes = useMemo(
    () => (comptesData ?? []).filter((compte: CompteBancaire) => compte.statut === "actif"),
    [comptesData]
  );
  const availableCheques = useMemo(
    () => availableChequesData?.cheques ?? [],
    [availableChequesData?.cheques]
  );
  const salaires = useMemo(() => detail?.salaires ?? [], [detail?.salaires]);
  const paiements = useMemo(() => detail?.paiements ?? [], [detail?.paiements]);
  const historiqueReports = useMemo(
    () => detail?.historiqueReports ?? [],
    [detail?.historiqueReports]
  );

  const salairesById = useMemo(
    () => Object.fromEntries(salaires.map((salaire) => [salaire.id, salaire])),
    [salaires]
  );

  const unpaidSalaires = useMemo(
    () => salaires.filter((salaire) => toNumber(salaire.montantRestant) > 0),
    [salaires]
  );

  const selectedSalaires = useMemo(
    () => unpaidSalaires.filter((salaire) => selectedRowKeys.includes(salaire.id)),
    [selectedRowKeys, unpaidSalaires]
  );

  const filteredEmployes = useMemo(() => {
    const query = employeeSearch.trim().toLowerCase();

    if (!query) {
      return employes;
    }

    return employes.filter((employe) => {
      const searchTarget = [
        employe.prenom,
        employe.nom,
        employe.poste,
        `${employe.prenom} ${employe.nom}`,
        `${employe.nom} ${employe.prenom}`,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchTarget.includes(query);
    });
  }, [employeeSearch, employes]);

  const filteredSalaires = useMemo(() => {
    const query = salarySearch.trim().toLowerCase();

    if (!query) {
      return salaires;
    }

    return salaires.filter((salaire) =>
      buildSearchText(
        salaire.mois,
        monthLabel(salaire.mois),
        salaire.statutCalcule || salaire.statut,
        formatMoney(salaire.montantNet),
        formatMoney(salaire.montantPaye),
        formatMoney(salaire.montantRestant),
        formatMoney(salaire.montantAjouteDepuisAncien)
      ).includes(query)
    );
  }, [salarySearch, salaires]);

  const filteredPaiements = useMemo(() => {
    const query = paymentSearch.trim().toLowerCase();

    if (!query) {
      return paiements;
    }

    return paiements.filter((paiement) =>
      buildSearchText(
        formatDateTime(paiement.datePaiement),
        paiement.salaire?.mois ? monthLabel(paiement.salaire.mois) : "",
        paiement.methodePaiement,
        paiement.referencePaiement,
        paiement.observations,
        formatMoney(paiement.montant),
        getPaiementSourceLabel(paiement)
      ).includes(query)
    );
  }, [paiements, paymentSearch]);

  const filteredReports = useMemo(() => {
    const query = reportSearch.trim().toLowerCase();

    if (!query) {
      return historiqueReports;
    }

    return historiqueReports.filter((report) =>
      buildSearchText(
        formatDateTime(report.dateOperation),
        report.sourceSalaire?.mois ? monthLabel(report.sourceSalaire.mois) : "",
        report.cibleSalaire?.mois ? monthLabel(report.cibleSalaire.mois) : "",
        formatMoney(report.montant)
      ).includes(query)
    );
  }, [historiqueReports, reportSearch]);

  const totalSelected = useMemo(
    () =>
      selectedSalaires.reduce((sum, salaire) => {
        const montant = amountsBySalaire[salaire.id];
        return sum + (montant !== undefined ? montant : toNumber(salaire.montantRestant));
      }, 0),
    [amountsBySalaire, selectedSalaires]
  );

  const eligibleCaisses = useMemo(
    () =>
      caisses.filter((caisse) => {
        const disponible = toNumber(caisse.soldeActuel);
        return totalSelected <= 0 || disponible >= totalSelected;
      }),
    [caisses, totalSelected]
  );

  const eligibleComptes = useMemo(
    () =>
      comptes.filter((compte) => {
        const disponible = toNumber(compte.solde);
        return totalSelected <= 0 || disponible >= totalSelected;
      }),
    [comptes, totalSelected]
  );

  const eligibleCheques = useMemo(
    () =>
      availableCheques.filter((cheque) => {
        const disponible = toNumber(cheque.montantDisponible);
        return totalSelected <= 0 || disponible >= totalSelected;
      }),
    [availableCheques, totalSelected]
  );

  const paymentMethodAvailability = useMemo(
    () => ({
      retrait_caisse: eligibleCaisses.length > 0,
      especes: eligibleCaisses.length > 0,
      virement: eligibleComptes.length > 0,
      cheque: eligibleCheques.length > 0,
    }),
    [eligibleCaisses.length, eligibleComptes.length, eligibleCheques.length]
  );

  const paymentMethodOptions = useMemo(
    () =>
      methodOptions.map((option) => ({
        ...option,
        disabled: !paymentMethodAvailability[option.value as PaymentMethod],
      })),
    [paymentMethodAvailability]
  );

  const hasAnyPaymentMethodAvailable = useMemo(
    () => Object.values(paymentMethodAvailability).some(Boolean),
    [paymentMethodAvailability]
  );

  const listMetrics = useMemo(() => {
    const totalRestant = filteredEmployes.reduce(
      (sum, employe) => sum + toNumber(employe.totalRestant),
      0
    );
    const impayesCount = filteredEmployes.filter((employe) => employe.nombreMoisImpayes > 0).length;
    const totalBase = filteredEmployes.reduce(
      (sum, employe) => sum + toNumber(employe.salaireBase),
      0
    );

    return {
      visibleCount: filteredEmployes.length,
      impayesCount,
      totalRestant,
      totalBase,
    };
  }, [filteredEmployes]);

  const detailResume = detail?.resume;
  const detailEmploye = detail?.employe;

  const openDetail = (record: EmployeSalaireSummary) => {
    setSelectedEmploye(record);
    setSelectedRowKeys([]);
    setAmountsBySalaire({});
  };

  const returnToList = () => {
    setSelectedEmploye(null);
    setSelectedRowKeys([]);
    setAmountsBySalaire({});
  };

  useEffect(() => {
    if (!focusEmployeId || employes.length === 0) {
      return;
    }

    const employe = employes.find((item) => item.id === focusEmployeId);
    if (employe) {
      setSelectedEmploye(employe);
      setSelectedRowKeys([]);
      setAmountsBySalaire({});
    }
  }, [focusEmployeId, employes]);

  const openCreateSalary = () => {
    if (selectedEmploye?.statut === "inactif") {
      message.warning("Un employe inactif ne peut pas recevoir de nouveau salaire.");
      return;
    }
    createForm.resetFields();
    createForm.setFieldsValue({
      mois: new Date().toISOString().slice(0, 7),
      montantBrut: detailEmploye?.salaireBase ?? selectedEmploye?.salaireBase ?? 0,
      siteId: undefined,
    });
    setCreateModalOpen(true);
  };

  const buildPaymentDefaults = (method: PaymentMethod) => {
    if (method === "virement") {
      return {
        methodePaiement: method,
        caisseId: undefined,
        compteId: eligibleComptes[0]?.id,
        chequeId: undefined,
        referencePaiement: undefined,
      };
    }

    if (method === "cheque") {
      return {
        methodePaiement: method,
        caisseId: undefined,
        compteId: undefined,
        chequeId: eligibleCheques[0]?.id,
        referencePaiement: undefined,
      };
    }

    return {
      methodePaiement: method,
      caisseId: eligibleCaisses[0]?.id,
      compteId: undefined,
      chequeId: undefined,
      referencePaiement: undefined,
    };
  };

  const resolveDefaultPaymentMethod = (): PaymentMethod | undefined => {
    const preferredMethod = detailEmploye?.methodePaiementSalaire;
    if (isPaymentMethod(preferredMethod) && paymentMethodAvailability[preferredMethod]) {
      return preferredMethod;
    }

    return (
      (Object.entries(paymentMethodAvailability).find(([, isAvailable]) => isAvailable)?.[0] as
        | PaymentMethod
        | undefined)
    );
  };

  const openPayment = () => {
    if (!selectedEmploye || selectedSalaires.length === 0) {
      message.warning("Selectionnez au moins un mois a payer");
      return;
    }
    if (selectedEmploye.statut === "inactif") {
      message.warning("Un employe inactif ne peut pas etre paye.");
      return;
    }
    if (!hasAnyPaymentMethodAvailable) {
      message.error(
        "Aucune source de paiement disponible pour ce montant. Verifiez la caisse, les comptes ou les cheques disponibles."
      );
      return;
    }

    const defaultMethod = resolveDefaultPaymentMethod();
    if (!defaultMethod) {
      message.error("Aucune methode de paiement exploitable n'est disponible.");
      return;
    }

    paymentForm.resetFields();
    paymentForm.setFieldsValue({
      ...buildPaymentDefaults(defaultMethod),
      reports: [],
    });
    setPaymentModalOpen(true);
  };

  const handleCreateSalary = async () => {
    if (!selectedEmploye) return;
    try {
      const values = await createForm.validateFields();
      await createSalaire({
        demandeurId: selectedEmploye.id,
        mois: values.mois,
        montantBrut: Number(values.montantBrut || 0),
        deductions: 0,
        siteId: values.siteId,
      }).unwrap();
      message.success("Salaire du mois cree");
      setCreateModalOpen(false);
    } catch (error) {
      const normalizedError = error as { data?: { message?: string }; error?: string };
      const errMsg = normalizedError.data?.message || normalizedError.error || "Creation impossible";
      if (typeof errMsg === "string") message.error(errMsg);
    }
  };

  const handlePay = async () => {
    if (!selectedEmploye) return;

    try {
      const values = await paymentForm.validateFields();

      const reports = (values.reports || []).reduce<
        Array<{ sourceSalaireId: string; cibleSalaireId: string; montant: number }>
      >((accumulator, item) => {
        if (!item?.sourceSalaireId || !item?.cibleSalaireId || !item?.montant) {
          return accumulator;
        }

        accumulator.push({
          sourceSalaireId: item.sourceSalaireId,
          cibleSalaireId: item.cibleSalaireId,
          montant: Number(item.montant),
        });

        return accumulator;
      }, []);

      for (const report of reports) {
        const sourceSalaire = salairesById[report.sourceSalaireId];
        const montantRestant = toNumber(sourceSalaire?.montantRestant);

        if (!sourceSalaire) {
          message.error("Le mois source du report est introuvable.");
          return;
        }

        if (report.montant > montantRestant) {
          message.error(
            `Vous ne pouvez pas recuperer plus que le montant restant du mois ${sourceSalaire.mois}. Reste disponible: ${formatMoney(montantRestant)}`
          );
          return;
        }
      }

      if (!values.methodePaiement) {
        message.error("Choisissez une methode de paiement");
        return;
      }

      const sourceType = getSourceTypeForMethod(values.methodePaiement);

      if (sourceType === "caisse" && eligibleCaisses.length === 0) {
        message.error("Aucune caisse ne couvre ce paiement pour le moment.");
        return;
      }
      if (sourceType === "compte" && eligibleComptes.length === 0) {
        message.error("Aucun compte bancaire ne couvre ce paiement pour le moment.");
        return;
      }
      if (sourceType === "cheque" && eligibleCheques.length === 0) {
        message.error("Aucun cheque disponible ne couvre ce paiement pour le moment.");
        return;
      }

      await payerSalairesEmploye({
        employeId: selectedEmploye.id,
        sourceType,
        caisseId: sourceType === "caisse" ? values.caisseId : undefined,
        compteId: sourceType === "compte" ? values.compteId : undefined,
        chequeId: sourceType === "cheque" ? values.chequeId : undefined,
        methodePaiement: values.methodePaiement,
        observations: values.observations,
        referencePaiement: values.referencePaiement?.trim(),
        salaires: selectedSalaires.map((salaire) => ({
          salaireId: salaire.id,
          montantAPayer:
            amountsBySalaire[salaire.id] !== undefined
              ? Number(amountsBySalaire[salaire.id])
              : toNumber(salaire.montantRestant),
        })),
        reports,
      }).unwrap();

      message.success("Paiement enregistre");
      setPaymentModalOpen(false);
      setSelectedRowKeys([]);
      setAmountsBySalaire({});
    } catch (error) {
      const normalizedError = error as { data?: { message?: string }; error?: string };
      const errMsg = normalizedError.data?.message || normalizedError.error || "Paiement impossible";
      if (typeof errMsg === "string") message.error(errMsg);
    }
  };

  const employeeColumns: ColumnsType<EmployeSalaireSummary> = [
    {
      title: "Employe",
      key: "employe",
      render: (_value, record) => (
        <div className="space-y-1">
          <Text strong className="!block !text-slate-900">
            {`${record.prenom} ${record.nom}`}
          </Text>
          <Text type="secondary" className="!block">
            {record.poste || "Poste non renseigne"}
          </Text>
          <Tag color={employeStatutColor[record.statut] || "default"}>{record.statut}</Tag>
        </div>
      ),
    },
    {
      title: "Salaire de base",
      dataIndex: "salaireBase",
      key: "salaireBase",
      render: (value: number) => formatMoney(value),
    },
    {
      title: "Mois impayes",
      dataIndex: "nombreMoisImpayes",
      key: "nombreMoisImpayes",
      render: (value: number) => <Tag color={value > 0 ? "orange" : "green"}>{value}</Tag>,
    },
    {
      title: "Reste a payer",
      dataIndex: "totalRestant",
      key: "totalRestant",
      render: (value: number) => formatMoney(value),
    },
    {
      title: "Dernier mois",
      key: "dernierSalaire",
      render: (_value, record) =>
        record.dernierSalaire?.mois ? monthLabel(record.dernierSalaire.mois) : "Aucun",
    },
    {
      title: "Action",
      key: "action",
      render: (_value, record) => (
        <Button size="small" icon={<EyeOutlined />} onClick={() => openDetail(record)}>
          Ouvrir
        </Button>
      ),
    },
  ];

  const salaryColumns: ColumnsType<Salaire> = [
    {
      title: "Mois",
      dataIndex: "mois",
      key: "mois",
      width: 220,
      render: (value: string, record) => (
        <div className="space-y-1">
          <Text strong className="!block !text-slate-900">
            {monthLabel(value)}
          </Text>
          <Text type="secondary" className="!block text-xs">
            {toNumber(record.montantRestant) > 0 ? "Pret pour reglement" : "Solde"}
          </Text>
        </div>
      ),
    },
    {
      title: "Net",
      dataIndex: "montantNet",
      key: "montantNet",
      width: 150,
      render: (value: number | string) => formatMoney(value),
    },
    {
      title: "Paye",
      dataIndex: "montantPaye",
      key: "montantPaye",
      responsive: ["xl"],
      render: (value: number | string) => formatMoney(value),
    },
    {
      title: "Restant",
      dataIndex: "montantRestant",
      key: "montantRestant",
      width: 150,
      render: (value: number | string) => formatMoney(value),
    },
    {
      title: "Ajout ancien",
      dataIndex: "montantAjouteDepuisAncien",
      key: "montantAjouteDepuisAncien",
      responsive: ["xl"],
      render: (value: number | string) => formatMoney(value),
    },
    {
      title: "Statut",
      key: "statutCalcule",
      width: 140,
      render: (_value, record) => (
        <Tag color={statutColor[record.statutCalcule || record.statut] || "default"}>
          {record.statutCalcule || record.statut}
        </Tag>
      ),
    },
    {
      title: "A payer maintenant",
      key: "montantAPayer",
      width: 180,
      render: (_value, record) => (
        <NumericInput
          min={0}
          max={toNumber(record.montantRestant)}
          precision={2}
          disabled={!selectedRowKeys.includes(record.id)}
          style={{ width: "100%" }}
          value={
            amountsBySalaire[record.id] !== undefined
              ? amountsBySalaire[record.id]
              : toNumber(record.montantRestant)
          }
          onChange={(value) =>
            setAmountsBySalaire((prev) => ({
              ...prev,
              [record.id]: Math.min(
                toNumber(record.montantRestant),
                Math.max(0, Number(value || 0))
              ),
            }))
          }
        />
      ),
    },
  ];

  return (
    <div className="space-y-6 p-6">
      {!selectedEmploye ? (
        <>
          <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 px-5 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)]">
            <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-2xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur">
                  <WalletOutlined />
                  Masse salariale
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  Gestion des salaires
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Liste des employes avec leur salaire de base, le reste a payer et un acces direct
                  a une vue integree pour piloter les mois, paiements et reports.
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
                    Employes visibles
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {listMetrics.visibleCount}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Total base: {data?.total ?? 0}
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
                    Employes impayes
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {listMetrics.impayesCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
                  <BankOutlined />
                </div>
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Reste visible
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(listMetrics.totalRestant)}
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
                    Base visible
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">
                    {formatMoney(listMetrics.totalBase)}
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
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
                      Repertoire des salaires par employe
                    </span>
                    <span className="block text-xs font-medium text-slate-500">
                      Ouverture en page integree pour gerer les mois, les paiements et les reports.
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Input
                      allowClear
                      value={employeeSearch}
                      onChange={(event) => setEmployeeSearch(event.target.value)}
                      prefix={<SearchOutlined />}
                      placeholder="Rechercher un employe ou un poste"
                      className="w-full sm:w-[320px]"
                    />
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {listMetrics.visibleCount} visible{listMetrics.visibleCount > 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              </div>
            }
          >
            <Table
              rowKey="id"
              loading={isFetching}
              columns={employeeColumns}
              dataSource={filteredEmployes}
              pagination={{ pageSize: 8 }}
              className={tableClassName}
              rowClassName={(_, index) =>
                index % 2 === 0 ? "bg-white" : "bg-slate-50/40"
              }
              locale={{
                emptyText: (
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      Aucun employe trouve
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ajuste la recherche pour retrouver un salarie.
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
                  Espace salaire
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  {selectedEmploye.prenom} {selectedEmploye.nom}
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Vue detaillee du salarie avec ses mois de salaire, son historique de paiement et
                  les outils de reglement multi-mois sans fenetre flottante.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">
                    Poste: {detailEmploye?.poste || selectedEmploye.poste || "-"}
                  </span>
                  <Tag color={employeStatutColor[selectedEmploye.statut] || "default"}>
                    {selectedEmploye.statut}
                  </Tag>
                </div>
              </div>

              <Button icon={<ArrowLeftOutlined />} onClick={returnToList} className={darkGlassButtonClass}>
                Retour aux salaires
              </Button>
            </div>
          </div>

          {!selectedEmploye || !detail ? (
            detailLoading ? (
              <Card className={`border-0 ${surfaceCardClass}`}>
                <Text>Chargement...</Text>
              </Card>
            ) : (
              <Card className={`border-0 ${surfaceCardClass}`}>
                <Empty description="Aucun detail" />
              </Card>
            )
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Salaire de base
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-slate-950">
                        {formatMoney(detailResume?.salaireBase)}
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
                        Total net
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-slate-950">
                        {formatMoney(detailResume?.totalNet)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                      <BankOutlined />
                    </div>
                  </div>
                </div>

                <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Total paye
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-slate-950">
                        {formatMoney(detailResume?.totalPaye)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-indigo-50 p-3 text-indigo-700">
                      <BankOutlined />
                    </div>
                  </div>
                </div>

                <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Reste a payer
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-slate-950">
                        {formatMoney(detailResume?.totalRestant)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">
                      <WalletOutlined />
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
                        Informations generales
                      </span>
                      <span className="block text-xs font-medium text-slate-500">
                        Identite du salarie et resume de son dossier de remuneration.
                      </span>
                    </div>
                  }
                >
                  <Descriptions bordered size="small" column={1} labelStyle={{ width: "36%", fontWeight: 600 }}>
                    <Descriptions.Item label="Employe">
                      {detailEmploye?.prenom} {detailEmploye?.nom}
                    </Descriptions.Item>
                    <Descriptions.Item label="Poste">
                      {detailEmploye?.poste || "-"}
                    </Descriptions.Item>
                    <Descriptions.Item label="Statut">
                      <Tag color={employeStatutColor[detailEmploye?.statut || ""] || "default"}>
                        {detailEmploye?.statut || "-"}
                      </Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="Mois totaux">
                      {detailResume?.nombreMois}
                    </Descriptions.Item>
                    <Descriptions.Item label="Mois impayes">
                      {detailResume?.nombreMoisImpayes}
                    </Descriptions.Item>
                    <Descriptions.Item label="Salaire de base">
                      {formatMoney(detailResume?.salaireBase)}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>

                <Card
                  className={`border-0 ${surfaceCardClass}`}
                  title={
                    <div>
                      <span className="block text-base font-semibold text-slate-900">
                        Synthese rapide
                      </span>
                      <span className="block text-xs font-medium text-slate-500">
                        Vue compacte du niveau de reglement pour la prise de decision.
                      </span>
                    </div>
                  }
                >
                  <Row gutter={[12, 12]}>
                    <Col span={24}>
                      <Card size="small">
                        <Statistic title="Total net" value={detailResume?.totalNet || 0} precision={2} />
                      </Card>
                    </Col>
                    <Col span={12}>
                      <Card size="small">
                        <Statistic title="Total paye" value={detailResume?.totalPaye || 0} precision={2} />
                      </Card>
                    </Col>
                    <Col span={12}>
                      <Card size="small">
                        <Statistic title="Restant" value={detailResume?.totalRestant || 0} precision={2} />
                      </Card>
                    </Col>
                  </Row>
                </Card>
              </div>

              <div className="sticky top-4 z-20 rounded-[22px] border border-emerald-100 bg-white/95 px-4 py-3 shadow-[0_12px_28px_rgba(15,23,42,0.07)] backdrop-blur">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-700">
                      Paiement en cours
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        {selectedRowKeys.length} mois sélectionné{selectedRowKeys.length > 1 ? "s" : ""}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        Total: {formatMoney(totalSelected)}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-slate-500">
                      Sélectionne les mois puis paye directement ici, sans remonter en haut de la page.
                    </p>
                  </div>

                  <Space wrap>
                    <Button
                      icon={<PlusOutlined />}
                      onClick={openCreateSalary}
                      disabled={!selectedEmploye || selectedEmploye.statut === "inactif"}
                      className={whiteButtonClass}
                    >
                      Ajouter un mois
                    </Button>
                    <Button
                      type="primary"
                      icon={<BankOutlined />}
                      onClick={openPayment}
                      disabled={selectedRowKeys.length === 0 || selectedEmploye?.statut === "inactif"}
                      className={gradientActionButtonClass}
                    >
                      Payer la sélection
                    </Button>
                  </Space>
                </div>
              </div>

              <Card
                className={`border-0 ${surfaceCardClass}`}
                title={
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <span className="block text-base font-semibold text-slate-900">
                        Mois de salaire
                      </span>
                      <span className="block text-xs font-medium text-slate-500">
                        Selectionne un ou plusieurs mois pour preparer le paiement.
                      </span>
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <Input
                        allowClear
                        value={salarySearch}
                        onChange={(event) => setSalarySearch(event.target.value)}
                        prefix={<SearchOutlined />}
                        placeholder="Rechercher un mois, statut ou montant"
                        className="w-full sm:w-[300px]"
                      />
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                        {filteredSalaires.length} visible{filteredSalaires.length > 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>
                }
                extra={<Text strong>Total selection: {formatMoney(totalSelected)}</Text>}
              >
                <Table
                  rowKey="id"
                  dataSource={filteredSalaires}
                  columns={salaryColumns}
                  loading={detailLoading}
                  pagination={{
                    pageSize: 8,
                    showSizeChanger: false,
                    showTotal: (total) => `${total} mois`,
                  }}
                  className={tableClassName}
                  scroll={{ x: 940 }}
                  locale={{
                    emptyText: (
                      <div className="py-8 text-center">
                        <p className="text-sm font-semibold text-slate-700">
                          Aucun mois trouve
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Ajuste la recherche pour retrouver un salaire.
                        </p>
                      </div>
                    ),
                  }}
                  rowSelection={{
                    selectedRowKeys,
                    preserveSelectedRowKeys: true,
                    onChange: (keys) => {
                      const validKeys = salaires
                        .filter((salaire) => toNumber(salaire.montantRestant) > 0)
                        .map((salaire) => salaire.id)
                        .filter((id) => keys.includes(id));
                      setSelectedRowKeys(validKeys);
                      setAmountsBySalaire((prev) => {
                        const next = { ...prev };
                        validKeys.forEach((id) => {
                          if (next[id] === undefined) {
                            const salaire = salaires.find((item) => item.id === id);
                            next[id] = toNumber(salaire?.montantRestant);
                          }
                        });
                        return next;
                      });
                    },
                    getCheckboxProps: (record) => ({
                      disabled: toNumber(record.montantRestant) <= 0,
                    }),
                  }}
                />
              </Card>

              <div className="grid gap-6 xl:grid-cols-2">
                <Card
                  className={`border-0 ${surfaceCardClass}`}
                  title={
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <span className="block text-base font-semibold text-slate-900">
                          Historique des paiements
                        </span>
                        <span className="block text-xs font-medium text-slate-500">
                          Recherche rapide par mois, methode, source ou reference.
                        </span>
                      </div>
                      <Input
                        allowClear
                        value={paymentSearch}
                        onChange={(event) => setPaymentSearch(event.target.value)}
                        prefix={<SearchOutlined />}
                        placeholder="Rechercher un paiement"
                        className="w-full lg:w-[280px]"
                      />
                    </div>
                  }
                >
                  <Table
                    rowKey="id"
                    dataSource={filteredPaiements}
                    pagination={{
                      pageSize: 6,
                      showSizeChanger: false,
                      showTotal: (total) => `${total} paiement(s)`,
                    }}
                    className={tableClassName}
                    scroll={{ x: 860 }}
                    locale={{
                      emptyText: (
                        <div className="py-8 text-center">
                          <p className="text-sm font-semibold text-slate-700">
                            Aucun paiement trouve
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Ajuste la recherche ou enregistre un premier reglement.
                          </p>
                        </div>
                      ),
                    }}
                    columns={[
                      {
                        title: "Date",
                        dataIndex: "datePaiement",
                        render: (value: string) => formatDateTime(value),
                      },
                      {
                        title: "Mois",
                        render: (_value: unknown, record: PaiementSalaire) =>
                          record.salaire?.mois ? monthLabel(record.salaire.mois) : "-",
                      },
                      {
                        title: "Montant",
                        dataIndex: "montant",
                        render: (value: number | string) => formatMoney(value),
                      },
                      {
                        title: "Methode",
                        dataIndex: "methodePaiement",
                      },
                      {
                        title: "Source",
                        render: (_value: unknown, record: PaiementSalaire) =>
                          getPaiementSourceLabel(record),
                      },
                    ]}
                  />
                </Card>

                <Card
                  className={`border-0 ${surfaceCardClass}`}
                  title={
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <span className="block text-base font-semibold text-slate-900">
                          Historique des reports
                        </span>
                        <span className="block text-xs font-medium text-slate-500">
                          Filtre les reports par mois source, mois cible ou montant.
                        </span>
                      </div>
                      <Input
                        allowClear
                        value={reportSearch}
                        onChange={(event) => setReportSearch(event.target.value)}
                        prefix={<SearchOutlined />}
                        placeholder="Rechercher un report"
                        className="w-full lg:w-[280px]"
                      />
                    </div>
                  }
                >
                  <Table
                    rowKey="id"
                    dataSource={filteredReports}
                    pagination={{
                      pageSize: 6,
                      showSizeChanger: false,
                      showTotal: (total) => `${total} report(s)`,
                    }}
                    className={tableClassName}
                    scroll={{ x: 820 }}
                    locale={{
                      emptyText: (
                        <div className="py-8 text-center">
                          <p className="text-sm font-semibold text-slate-700">
                            Aucun report trouve
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Les reports entre mois s&apos;afficheront ici.
                          </p>
                        </div>
                      ),
                    }}
                    columns={[
                      {
                        title: "Date",
                        dataIndex: "dateOperation",
                        render: (value: string) => formatDateTime(value),
                      },
                      {
                        title: "Source",
                        render: (_value: unknown, record: HistoriqueReport) =>
                          record.sourceSalaire?.mois ? monthLabel(record.sourceSalaire.mois) : "-",
                      },
                      {
                        title: "Cible",
                        render: (_value: unknown, record: HistoriqueReport) =>
                          record.cibleSalaire?.mois ? monthLabel(record.cibleSalaire.mois) : "-",
                      },
                      {
                        title: "Montant",
                        dataIndex: "montant",
                        render: (value: number | string) => formatMoney(value),
                      },
                    ]}
                  />
                </Card>
              </div>
            </>
          )}
        </>
      )}

      <Modal
        title="Creer le salaire d'un mois"
        open={createModalOpen}
        onCancel={() => setCreateModalOpen(false)}
        onOk={handleCreateSalary}
        confirmLoading={creatingSalary}
      >
        <Form form={createForm} layout="vertical">
          <Form.Item
            name="mois"
            label="Mois"
            rules={[{ required: true, message: "Le mois est obligatoire" }]}
          >
            <Input type="month" />
          </Form.Item>
          <Form.Item
            name="montantBrut"
            label="Salaire brut"
            rules={[{ required: true, message: "Le montant brut est obligatoire" }]}
          >
            <NumericInput min={0} step={1} precision={0} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="siteId" label="Site d'affectation">
            <Select
              allowClear
              options={(sitesData?.sites ?? [])
                .filter((site) => site.statut === "actif")
                .map((site) => ({
                  value: site.id,
                  label: `${site.code} - ${site.nom}`,
                }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Payer les salaires selectionnes"
        open={paymentModalOpen}
        onCancel={() => setPaymentModalOpen(false)}
        onOk={handlePay}
        width={900}
        confirmLoading={paying}
      >
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
          <Text>
            Mois selectionnes:{" "}
            {selectedSalaires.length > 0
              ? selectedSalaires.map((salaire) => monthLabel(salaire.mois)).join(", ")
              : "Aucun"}
          </Text>
          <Text strong>Total A payer maintenant: {formatMoney(totalSelected)}</Text>

          <Form form={paymentForm} layout="vertical">
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="methodePaiement"
                  label="Methode de paiement"
                  rules={[{ required: true, message: "Choisissez une methode" }]}
                >
                  <Select
                    options={paymentMethodOptions}
                    onChange={(value) => {
                      if (!isPaymentMethod(value)) {
                        return;
                      }
                      paymentForm.setFieldsValue({
                        ...buildPaymentDefaults(value),
                      });
                    }}
                  />
                </Form.Item>
              </Col>

              {(selectedMethodePaiement === "retrait_caisse" ||
                selectedMethodePaiement === "especes" ||
                !selectedMethodePaiement) && (
                <Col xs={24} md={12}>
                  <Form.Item
                    name="caisseId"
                    label="Caisse source"
                    rules={[{ required: true, message: "Choisissez une caisse" }]}
                  >
                    <Select
                      options={eligibleCaisses.map((caisse) => ({
                        value: caisse.id,
                        label: `${caisse.nom} (${formatMoney(caisse.soldeActuel)})`,
                      }))}
                      notFoundContent="Aucune caisse disponible pour ce montant"
                    />
                  </Form.Item>
                </Col>
              )}

              {selectedMethodePaiement === "virement" && (
                <Col xs={24} md={12}>
                  <Form.Item
                    name="compteId"
                    label="Compte bancaire source"
                    rules={[{ required: true, message: "Choisissez un compte bancaire" }]}
                  >
                    <Select
                      options={eligibleComptes.map((compte: CompteBancaire) => ({
                        value: compte.id,
                        label: `${compte.numeroCompte} - ${compte.banque?.nom || "Banque"} (${formatMoney(
                          compte.solde
                        )})`,
                      }))}
                      notFoundContent="Aucun compte disponible pour ce montant"
                    />
                  </Form.Item>
                </Col>
              )}

              {selectedMethodePaiement === "cheque" && (
                <Col xs={24} md={12}>
                  <Form.Item
                    name="chequeId"
                    label="Cheque source"
                    rules={[{ required: true, message: "Choisissez un cheque" }]}
                  >
                    <Select
                      options={eligibleCheques.map((cheque: Cheque) => ({
                        value: cheque.id,
                        label: `${cheque.numeroCheque} - ${cheque.banque?.nom || "Banque"} (${formatMoney(
                          cheque.montantDisponible
                        )})`,
                      }))}
                      notFoundContent="Aucun cheque disponible pour ce montant"
                    />
                  </Form.Item>
                </Col>
              )}
            </Row>

            <Form.Item
              name="referencePaiement"
              label={selectedMethodePaiement === "virement" ? "Reference de virement" : "Reference"}
              rules={[
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (getFieldValue("methodePaiement") !== "virement") {
                      return Promise.resolve();
                    }
                    if (typeof value === "string" && value.trim().length >= 3) {
                      return Promise.resolve();
                    }
                    return Promise.reject(
                      new Error("La reference de virement est obligatoire pour cette methode")
                    );
                  },
                }),
              ]}
            >
              <Input placeholder="Numero, reference bancaire, piece..." />
            </Form.Item>

            <Form.Item name="observations" label="Observations">
              <Input.TextArea rows={3} placeholder="Commentaire du paiement" />
            </Form.Item>

            <Divider orientation="left">Reporter un reliquat d'un ancien mois</Divider>

            <Form.List name="reports">
              {(fields, { add, remove }) => (
                <Space direction="vertical" style={{ width: "100%" }}>
                  {fields.map((field) => (
                    <Card
                      key={field.key}
                      size="small"
                      extra={
                        <Button type="link" danger onClick={() => remove(field.name)}>
                          Supprimer
                        </Button>
                      }
                    >
                      <Row gutter={12}>
                        <Col xs={24} md={8}>
                          <Form.Item
                            {...field}
                            name={[field.name, "sourceSalaireId"]}
                            label="Ancien mois source"
                            rules={[{ required: true, message: "Choisissez le mois source" }]}
                          >
                            <Select
                              options={unpaidSalaires.map((salaire) => ({
                                value: salaire.id,
                                label: `${monthLabel(salaire.mois)} - reste ${formatMoney(
                                  salaire.montantRestant
                                )}`,
                              }))}
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={24} md={8}>
                          <Form.Item
                            {...field}
                            name={[field.name, "cibleSalaireId"]}
                            label="Nouveau mois cible"
                            rules={[{ required: true, message: "Choisissez le mois cible" }]}
                          >
                            <Select
                              options={salaires.map((salaire) => ({
                                value: salaire.id,
                                label: `${monthLabel(salaire.mois)} - net ${formatMoney(
                                  salaire.montantNet
                                )}`,
                              }))}
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={24} md={8}>
                          <Form.Item
                            {...field}
                            name={[field.name, "montant"]}
                            label="Montant a reporter"
                            rules={[
                              { required: true, message: "Saisissez le montant" },
                              ({ getFieldValue }) => ({
                                validator(_, value) {
                                  const sourceSalaireId = getFieldValue([
                                    "reports",
                                    field.name,
                                    "sourceSalaireId",
                                  ]);
                                  const sourceSalaire = salairesById[sourceSalaireId];
                                  const montantRestant = toNumber(sourceSalaire?.montantRestant);

                                  if (value === undefined || value === null || value === "") {
                                    return Promise.resolve();
                                  }

                                  if (!sourceSalaire) {
                                    return Promise.resolve();
                                  }

                                  if (Number(value) > montantRestant) {
                                    return Promise.reject(
                                      new Error(
                                        `Le montant ne doit pas depasser le reste disponible: ${formatMoney(montantRestant)}`
                                      )
                                    );
                                  }

                                  return Promise.resolve();
                                },
                              }),
                            ]}
                          >
                            <NumericInput
                              min={0.01}
                              precision={2}
                              style={{ width: "100%" }}
                              placeholder="Montant a reporter"
                            />
                          </Form.Item>
                        </Col>
                      </Row>
                    </Card>
                  ))}
                  <Button onClick={() => add()} icon={<PlusOutlined />}>
                    Ajouter un report
                  </Button>
                </Space>
              )}
            </Form.List>
          </Form>
        </Space>
      </Modal>
    </div>
  );
};

export default SalairesPage;
