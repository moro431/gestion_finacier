import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Upload,
  Typography,
  message,
} from "antd";
import type { TableColumnsType, UploadFile } from "antd";
import NumericInput from "../../components/ui/NumericInput";
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  FileAddOutlined,
  InboxOutlined,
  PaperClipOutlined,
  SafetyOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { useLocation } from "react-router-dom";
import {
  DemandeDepense,
  DemandeFacture,
  DemandePaiement,
  PayDemandePayload,
  useApproveDemandeMutation,
  useCreateDemandeMutation,
  useDeleteDemandeMutation,
  useGetDemandeByIdQuery,
  useGetDemandesQuery,
  usePayDemandeMutation,
  useUpdateDemandeMutation,
} from "../../redux/slices/demandeDepenseSlice";
import {
  type Demandeur,
  useGetDemandeursQuery,
} from "../../redux/slices/demandeurSlice";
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

const { Title, Text } = Typography;
const { Dragger } = Upload;

const statutColor: Record<string, string> = {
  brouillon: "default",
  rejetee: "red",
  payee: "gold",
  remboursee: "purple",
};

const statutLabel: Record<string, string> = {
  brouillon: "En preparation",
  rejetee: "Rejetee",
  payee: "Payee",
  remboursee: "Remboursee",
};

const prioriteColor: Record<string, string> = {
  basse: "default",
  normale: "blue",
  haute: "orange",
  urgente: "red",
};

const typeColor: Record<string, string> = {
  fournitures: "geekblue",
  transport: "cyan",
  carburant: "orange",
  maintenance: "purple",
  salaire: "green",
  autre: "default",
};

const typeLabel: Record<string, string> = {
  fournitures: "Fournitures",
  transport: "Transport",
  carburant: "Carburant",
  maintenance: "Maintenance",
  salaire: "Salaire",
  autre: "Autre",
};

const currency = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const getFileUrl = (filePath?: string | null) => {
  if (!filePath) return null;

  const normalized = String(filePath)
    .replace(/\\\\/g, "/")
    .replace(/^\/+/, "");

  const relativePath = normalized.startsWith("uploads/")
    ? normalized
    : `uploads/${normalized}`;

  return `http://localhost:5021/${relativePath}`;
};

const getFileName = (filePath?: string | null) => {
  if (!filePath) return "Pièce jointe";
  const normalized = String(filePath).replace(/\\\\/g, "/");
  const parts = normalized.split("/");
  return parts[parts.length - 1] || "Pièce jointe";
};

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toDateInputValue = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatMoney = (value?: string | number | null) => {
  if (value === null || value === undefined || value === "") return "—";
  const amount = Number(value);
  if (Number.isNaN(amount)) return "—";
  return `${currency.format(amount)} UM`;
};

const surfaceCardClass =
  "overflow-hidden rounded-[24px] border-0 shadow-[0_16px_40px_rgba(15,23,42,0.07)]";

const tableClassName =
  "[&_.ant-table]:bg-transparent [&_.ant-table-container]:!border-0 [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-slate-200 [&_.ant-table-thead>tr>th]:!bg-slate-100/80 [&_.ant-table-thead>tr>th]:!py-4 [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-[0.18em] [&_.ant-table-tbody>tr>td]:!border-slate-100 [&_.ant-table-tbody>tr>td]:!py-4";

const darkGlassButtonClass =
  "border-white/20 bg-white/10 text-white hover:!border-white/35 hover:!bg-white/15 hover:!text-white";

const gradientActionButtonClass =
  "rounded-full border-0 bg-gradient-to-r from-emerald-500 via-emerald-600 to-cyan-600 shadow-[0_16px_32px_rgba(5,150,105,0.28)]";

const actionButtonClass =
  "rounded-full border-0 shadow-sm";

const openActionButtonClass =
  `${actionButtonClass} bg-sky-50 text-sky-700 hover:!bg-sky-100 hover:!text-sky-800`;

const factureActionButtonClass =
  `${actionButtonClass} bg-amber-50 text-amber-700 hover:!bg-amber-100 hover:!text-amber-800`;

const payActionButtonClass =
  `${actionButtonClass} bg-emerald-50 text-emerald-700 hover:!bg-emerald-100 hover:!text-emerald-800`;

const editActionButtonClass =
  `${actionButtonClass} bg-cyan-50 text-cyan-700 hover:!bg-cyan-100 hover:!text-cyan-800`;

const deleteActionButtonClass =
  `${actionButtonClass} bg-rose-50 text-rose-700 hover:!bg-rose-100 hover:!text-rose-800`;

type ActionOrigin = "list" | "detail";

type UploadListItem = UploadFile;

interface DemandeFormValues {
  demandeurId: string;
  typeDepense: string;
  description?: string;
  priorite?: string;
  siteId?: string;
}

interface ApprovalFormValues {
  nomFournisseur: string;
  numeroFacture?: string;
  dateFacture?: string;
  montantFacture: number | string;
  observationsFacture?: string;
}

interface PaymentFormValues extends PayDemandePayload {
  referenceBancaire?: string;
}

interface ApiErrorShape {
  data?: {
    message?: string;
    suggestion?: string;
    errors?: Array<{ msg?: string }>;
  };
  message?: string;
}

const getDemandeurLabel = (record?: DemandeDepense | null) => {
  if (!record) return "—";

  if (record.demandeurNom) return record.demandeurNom;

  const prenom = record.demandeur?.prenom || "";
  const nom = record.demandeur?.nom || "";
  const fullName = `${prenom} ${nom}`.trim();
  if (fullName) return fullName;

  return record.demandeur?.username || "—";
};

const getErrorDetails = (err: unknown): ApiErrorShape => {
  if (typeof err !== "object" || err === null) {
    return {};
  }

  return err as ApiErrorShape;
};

const getErrorMessage = (err: unknown, fallback: string) => {
  const error = getErrorDetails(err);
  const validationErrors = error.data?.errors;

  if (Array.isArray(validationErrors) && validationErrors.length > 0) {
    const messages = validationErrors
      .map((item) => item.msg?.trim())
      .filter((msg): msg is string => Boolean(msg));

    if (messages.length > 0) {
      return messages.join(" | ");
    }
  }

  return error.data?.message || error.message || fallback;
};

const getLatestFacture = (factures?: DemandeFacture[]) => {
  if (!factures || factures.length === 0) return null;
  return [...factures].sort(
    (a, b) =>
      new Date(b.createdAt || b.dateFacture || 0).getTime() -
      new Date(a.createdAt || a.dateFacture || 0).getTime()
  )[0];
};

const getPaiementSourceLabel = (paiement?: DemandePaiement | null) => {
  if (!paiement) return "—";
  if (paiement.sourceType === "caisse") return `Caisse: ${paiement.caisse?.nom || "—"}`;
  if (paiement.sourceType === "compte") {
    return `Compte: ${paiement.compte?.numeroCompte || "—"}${paiement.compte?.banque?.nom ? ` (${paiement.compte.banque.nom})` : ""}`;
  }
  if (paiement.sourceType === "cheque") {
    return `Chèque: ${paiement.cheque?.numeroCheque || "—"}${paiement.cheque?.banque?.nom ? ` (${paiement.cheque.banque.nom})` : ""}`;
  }
  return "Source non renseignée";
};

const getPaiementSourceStatusLabel = (paiement?: DemandePaiement | null) => {
  if (!paiement) return "—";
  if (paiement.sourceType === "caisse") return paiement.caisse?.statut || "—";
  if (paiement.sourceType === "compte") return paiement.compte?.statut || "—";
  if (paiement.sourceType === "cheque") return paiement.cheque?.statut || "—";
  return "—";
};

const getPaiementSourceAvailabilityLabel = (paiement?: DemandePaiement | null) => {
  if (!paiement?.sourceType) return "—";
  if (paiement.sourceType === "caisse") return "Solde disponible avant paiement";
  if (paiement.sourceType === "compte") return "Solde du compte avant paiement";
  return "Montant disponible du chèque avant paiement";
};

const normalizeDemandeStatus = (status?: string | null) => {
  if (status === "payee") return "payee";
  if (!status || status === "brouillon" || status === "soumise" || status === "approuvee") {
    return "brouillon";
  }
  return status || "brouillon";
};

const hasRegisteredFacture = (record?: Pick<DemandeDepense, "factures"> | null) => {
  if (!record) return false;
  return Array.isArray(record.factures) && record.factures.length > 0;
};

const BesoinsPage = () => {
  const location = useLocation();
  const { data, isFetching } = useGetDemandesQuery();
  const { data: demandeursData } = useGetDemandeursQuery();
  const { data: caissesData } = useGetCaissesQuery();
  const { data: comptesData } = useGetComptesQuery();
  const { data: availableChequesData } = useGetAvailableChequesQuery();
  const { data: sitesData } = useGetSitesQuery();
  const [createDemande, { isLoading: creating }] = useCreateDemandeMutation();
  const [updateDemande, { isLoading: updating }] = useUpdateDemandeMutation();
  const [deleteDemande, { isLoading: deleting }] = useDeleteDemandeMutation();
  const [approveDemande, { isLoading: approving }] = useApproveDemandeMutation();
  const [payDemande, { isLoading: paying }] = usePayDemandeMutation();

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DemandeDepense | null>(null);
  const [detailRecordId, setDetailRecordId] = useState<string | null>(null);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approvalRecord, setApprovalRecord] = useState<DemandeDepense | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentOrigin, setPaymentOrigin] = useState<ActionOrigin>("list");
  const [payingRecord, setPayingRecord] = useState<DemandeDepense | null>(null);
  const [paymentRecordId, setPaymentRecordId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [approvalFile, setApprovalFile] = useState<File | null>(null);
  const [workflowTargetId, setWorkflowTargetId] = useState<string | null>(null);
  const [uploadList, setUploadList] = useState<UploadListItem[]>([]);
  const [approvalUploadList, setApprovalUploadList] = useState<UploadListItem[]>([]);
  const [form] = Form.useForm<DemandeFormValues>();
  const [approvalForm] = Form.useForm<ApprovalFormValues>();
  const [paymentForm] = Form.useForm<PaymentFormValues>();

  const selectedPaymentSourceType = Form.useWatch("sourceType", paymentForm) as
    | PaymentFormValues["sourceType"]
    | undefined;
  const selectedPaymentCaisseId = Form.useWatch("caisseId", paymentForm) as string | undefined;
  const selectedPaymentCompteId = Form.useWatch("compteId", paymentForm) as string | undefined;
  const selectedPaymentChequeId = Form.useWatch("chequeId", paymentForm) as string | undefined;
  const { data: detailDemande, isFetching: detailLoading } = useGetDemandeByIdQuery(
    detailRecordId || "",
    { skip: !detailRecordId }
  );
  const { data: paymentDetail, isFetching: paymentDetailLoading } = useGetDemandeByIdQuery(
    paymentRecordId || "",
    { skip: !paymentRecordId }
  );

  const demandes = useMemo(() => data?.demandes ?? [], [data?.demandes]);
  const focusDemandeId = (location.state as { focusDemandeId?: string } | null)?.focusDemandeId;
  const demandeurs = useMemo(
    () =>
      (demandeursData?.demandeurs ?? []).filter((d: Demandeur) => {
        if (d.typeEmploye !== "demandeur") return false;
        if (d.statut === "actif") return true;
        return d.id === (editing?.demandeurId || editing?.demandeur?.id);
      }),
    [demandeursData?.demandeurs, editing?.demandeur?.id, editing?.demandeurId]
  );
  const caisses = useMemo(
    () =>
      (caissesData?.caisses ?? []).filter(
        (c: Caisse) => !["fermee", "suspendue"].includes(c.statut || "")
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
  const siteOptions = useMemo(
    () =>
      (sitesData?.sites ?? [])
        .filter((site) => site.statut === "actif")
        .map((site) => ({
          value: site.id,
          label: `${site.code} - ${site.nom}`,
        })),
    [sitesData?.sites]
  );

  const brouillonsCount = demandes.filter(
    (d) => normalizeDemandeStatus(d.statut) === "brouillon"
  ).length;
  const payeesCount = demandes.filter((d) => d.statut === "payee").length;
  const piecesCount = demandes.filter((d) => Boolean(d.justification)).length;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return demandes;
    return demandes.filter((d) =>
      [
        d.numeroDemande,
        d.typeDepense,
        normalizeDemandeStatus(d.statut),
        statutLabel[normalizeDemandeStatus(d.statut)] || "",
        d.demandeurNom || d.demandeur?.username || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [demandes, search]);

  const selectedPaymentCaisse = useMemo(
    () => caisses.find((c) => c.id === selectedPaymentCaisseId),
    [caisses, selectedPaymentCaisseId]
  );

  const selectedPaymentCompte = useMemo(
    () => comptes.find((compte) => compte.id === selectedPaymentCompteId),
    [comptes, selectedPaymentCompteId]
  );

  const selectedPaymentCheque = useMemo(
    () => availableCheques.find((cheque: Cheque) => cheque.id === selectedPaymentChequeId),
    [availableCheques, selectedPaymentChequeId]
  );

  const visibleMontant = useMemo(
    () =>
      filtered.reduce((sum, item) => {
        const amount = Number(item.montant || 0);
        return sum + (Number.isNaN(amount) ? 0 : amount);
      }, 0),
    [filtered]
  );

  const urgentesCount = useMemo(
    () => filtered.filter((item) => item.priorite === "urgente").length,
    [filtered]
  );

  const activeDetailDemande = useMemo(
    () => detailDemande ?? demandes.find((item) => item.id === detailRecordId) ?? null,
    [detailDemande, demandes, detailRecordId]
  );

  const detailFactures = useMemo(() => {
    const items = detailDemande?.factures ?? [];
    return [...items].sort(
      (a, b) =>
        new Date(b.createdAt || b.dateFacture || 0).getTime() -
        new Date(a.createdAt || a.dateFacture || 0).getTime()
    );
  }, [detailDemande]);

  const approvalMinDate = useMemo(
    () => toDateInputValue(approvalRecord?.dateDemande),
    [approvalRecord?.dateDemande]
  );

  const detailPaiements = useMemo(() => {
    const items = detailDemande?.paiements ?? [];
    return [...items].sort(
      (a, b) =>
        new Date(b.createdAt || b.datePaiement || 0).getTime() -
        new Date(a.createdAt || a.datePaiement || 0).getTime()
    );
  }, [detailDemande]);

  const paymentFacture = useMemo(
    () => getLatestFacture(paymentDetail?.factures),
    [paymentDetail]
  );

  const detailMontantRestant = useMemo(() => {
    const montant = Number(activeDetailDemande?.montant || 0);
    const paye = Number(activeDetailDemande?.montantPaye || 0);
    return Math.max(0, montant - paye);
  }, [activeDetailDemande]);

  const activeDetailStatus = useMemo(
    () => normalizeDemandeStatus(activeDetailDemande?.statut),
    [activeDetailDemande]
  );

  const activeDetailHasFacture = useMemo(() => {
    if (detailFactures.length > 0) return true;
    return hasRegisteredFacture(activeDetailDemande);
  }, [activeDetailDemande, detailFactures]);

  const paymentAmount = useMemo(
    () =>
      Number(
        paymentFacture?.montantTotal ??
          paymentFacture?.montant ??
          payingRecord?.montant ??
          0
      ),
    [paymentFacture, payingRecord]
  );

  const paymentSourceInsufficient = useMemo(() => {
    if (!payingRecord || paymentAmount < 0.01) return false;

    if (selectedPaymentSourceType === "caisse" && selectedPaymentCaisse) {
      return Number(selectedPaymentCaisse.soldeActuel || 0) < paymentAmount;
    }

    if (selectedPaymentSourceType === "compte" && selectedPaymentCompte) {
      return Number(selectedPaymentCompte.solde || 0) < paymentAmount;
    }

    if (selectedPaymentSourceType === "cheque" && selectedPaymentCheque) {
      return Number(selectedPaymentCheque.montantDisponible || 0) < paymentAmount;
    }

    return false;
  }, [
    payingRecord,
    paymentAmount,
    selectedPaymentSourceType,
    selectedPaymentCaisse,
    selectedPaymentCompte,
    selectedPaymentCheque,
  ]);

  useEffect(() => {
    if (focusDemandeId) {
      setDetailRecordId(focusDemandeId);
    }
  }, [focusDemandeId]);

  const resetCreateEditModal = () => {
    setModalOpen(false);
    setEditing(null);
    setFile(null);
    setUploadList([]);
    form.resetFields();
  };

  const resetApprovalModal = () => {
    setApprovalOpen(false);
    setApprovalRecord(null);
    setApprovalFile(null);
    setApprovalUploadList([]);
    approvalForm.resetFields();
  };

  const resetPaymentModal = () => {
    setPaymentOpen(false);
    setPaymentOrigin("list");
    setPayingRecord(null);
    setPaymentRecordId(null);
    paymentForm.resetFields();
  };

  const openNew = () => {
    const activeDemandeurs = (demandeursData?.demandeurs ?? []).filter(
      (d: Demandeur) => d.typeEmploye === "demandeur" && d.statut === "actif"
    );

    if (activeDemandeurs.length === 0) {
      message.error("Aucun demandeur actif n'est disponible pour creer un besoin.");
      return;
    }

    setEditing(null);
    setFile(null);
    setUploadList([]);
    form.resetFields();
    form.setFieldsValue({ typeDepense: "autre", priorite: "normale", siteId: undefined });
    setModalOpen(true);
  };

  const openEdit = (record: DemandeDepense) => {
    setEditing(record);
    setFile(null);
    setUploadList([]);
    form.setFieldsValue({
      demandeurId: record.demandeurId || record.demandeur?.id,
      typeDepense: record.typeDepense,
      description: record.description ?? undefined,
      priorite: record.priorite || "normale",
      siteId: record.siteId || record.site?.id || undefined,
    });
    setModalOpen(true);
  };

  const openDetails = (record: DemandeDepense) => {
    setDetailRecordId(record.id);
  };

  const returnToList = () => {
    setDetailRecordId(null);
  };

  const openApprove = (record: DemandeDepense) => {
    setApprovalRecord(record);
    setApprovalFile(null);
    setApprovalUploadList([]);
    approvalForm.resetFields();
    approvalForm.setFieldsValue({
      nomFournisseur: "",
      numeroFacture: `FAC-${Date.now()}`,
      dateFacture: toDateInputValue(record.dateDemande) || new Date().toISOString().slice(0, 10),
      montantFacture:
        record.montant !== null && record.montant !== undefined && record.montant !== ""
          ? Number(record.montant)
          : undefined,
      observationsFacture: record.description || "",
    });
    setApprovalOpen(true);
  };

  const openPayment = (record: DemandeDepense, origin: ActionOrigin = "list") => {
    if (origin === "detail") {
      setDetailRecordId(record.id);
    }

    setPaymentOrigin(origin);
    setPayingRecord(record);
    setPaymentRecordId(record.id);
    paymentForm.resetFields();
    paymentForm.setFieldsValue({
      sourceType: "caisse",
      caisseId: undefined,
      compteId: undefined,
      chequeId: undefined,
      referenceBancaire: record.numeroDemande,
      observationsPaiement: record.description || "",
    });
    setPaymentOpen(true);
  };

  const handleSubmit = async (values: DemandeFormValues) => {
    try {
      if (editing) {
        let payload: Partial<DemandeDepense> | FormData = {
          typeDepense: values.typeDepense,
          description: values.description,
          priorite: values.priorite,
          demandeurId: values.demandeurId,
          siteId: values.siteId,
        };

        if (file) {
          const formData = new FormData();
          Object.entries(payload).forEach(([key, value]) => {
            formData.append(key, String(value ?? ""));
          });
          formData.append("justificatif", file);
          payload = formData;
        }

        await updateDemande({
          id: editing.id,
          data: payload,
        }).unwrap();
        message.success("Besoin mis à jour");
      } else {
        const formData = new FormData();
        formData.append("typeDepense", values.typeDepense);
        formData.append("description", values.description || "");
        formData.append("priorite", values.priorite || "normale");
        formData.append("demandeurId", values.demandeurId);
        if (values.siteId) formData.append("siteId", values.siteId);
        if (file) formData.append("justificatif", file);

        await createDemande(formData).unwrap();
        message.success("Besoin créé en statut brouillon");
      }

      resetCreateEditModal();
    } catch (err: unknown) {
      message.error(getErrorMessage(err, "Erreur sur l'opération"));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDemande(id).unwrap();
      message.success("Besoin supprimé");
    } catch (err: unknown) {
      message.error(getErrorMessage(err, "Suppression impossible"));
    }
  };

  const handleApproveWorkflow = async (values: ApprovalFormValues) => {
    if (!approvalRecord) return;

    try {
      setWorkflowTargetId(approvalRecord.id);
      const formData = new FormData();
      formData.append("nomFournisseur", values.nomFournisseur);
      formData.append("numeroFacture", values.numeroFacture || `FAC-${Date.now()}`);
      formData.append("dateFacture", values.dateFacture || approvalMinDate || new Date().toISOString().slice(0, 10));
      formData.append("montantFacture", String(values.montantFacture));
      formData.append("observationsFacture", values.observationsFacture || "");
      if (approvalFile) {
        formData.append("factureDocument", approvalFile);
      }

      await approveDemande({ id: approvalRecord.id, data: formData }).unwrap();
      message.success("Facture enregistrée sur le besoin");
      setDetailRecordId(approvalRecord.id);
      resetApprovalModal();
    } catch (err: unknown) {
      message.error(getErrorMessage(err, "Enregistrement de la facture impossible"));
    } finally {
      setWorkflowTargetId(null);
    }
  };

  const handlePaySubmit = async (values: PaymentFormValues) => {
    if (!payingRecord) return;

    if (!paymentFacture) {
      message.error("Aucune facture enregistrée sur ce besoin. Ajoutez d'abord la facture avant le paiement.");
      return;
    }

    if (paymentSourceInsufficient) {
      const sourceLabel =
        selectedPaymentSourceType === "compte"
          ? "le compte bancaire sélectionné"
          : selectedPaymentSourceType === "cheque"
            ? "le chèque sélectionné"
            : "la caisse sélectionnée";
      message.warning(`Solde insuffisant dans ${sourceLabel}`);
      if (selectedPaymentSourceType === "caisse") {
        message.info("Veuillez alimenter la caisse avant de poursuivre ce paiement.");
      }
      return;
    }

    if (paymentAmount < 0.01) {
      message.error("Le montant de la facture est invalide");
      return;
    }

    try {
      await payDemande({
        id: payingRecord.id,
        data: {
          sourceType: values.sourceType,
          caisseId: values.caisseId,
          compteId: values.compteId,
          chequeId: values.chequeId,
          referenceBancaire:
            values.referenceBancaire?.trim() ||
            paymentFacture.numeroFacture ||
            payingRecord.numeroDemande,
          observationsPaiement: values.observationsPaiement || "",
        },
      }).unwrap();
      message.success("Paiement du besoin enregistré");
      if (paymentOrigin === "detail") {
        setDetailRecordId(payingRecord.id);
      }
      resetPaymentModal();
    } catch (err: unknown) {
      const errorMessage = getErrorMessage(err, "Paiement impossible");
      const suggestion = getErrorDetails(err).data?.suggestion;
      if (suggestion) {
        message.warning(errorMessage);
        message.info(suggestion);
        return;
      }
      message.error(errorMessage);
    }
  };

  const columns: TableColumnsType<DemandeDepense> = [
    {
      title: "Besoin",
      key: "besoin",
      render: (_value: unknown, record: DemandeDepense) => (
        <div className="min-w-[220px]">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 via-cyan-500 to-slate-700 text-white shadow-md">
              <FileAddOutlined />
            </div>
            <div className="min-w-0 flex-1">
              <Space size={[8, 8]} wrap>
                <Text strong className="!text-slate-900">
                  {record.numeroDemande || "—"}
                </Text>
                <Tag color={typeColor[record.typeDepense] || "default"}>
                  {typeLabel[record.typeDepense] || record.typeDepense || "Autre"}
                </Tag>
              </Space>
              <Text type="secondary" className="!mt-2 !block">
                Demandeur: {getDemandeurLabel(record)}
              </Text>
              <Text type="secondary" className="!block text-xs">
                Demande: {formatDate(record.dateDemande)}
              </Text>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Montant",
      dataIndex: "montant",
      key: "montant",
      render: (value: string | number) => (
        <Text strong className="!text-base !text-slate-900">
          {formatMoney(value)}
        </Text>
      ),
    },
    {
      title: "Priorité",
      key: "priorite",
      render: (_value: unknown, record: DemandeDepense) => (
        <div>
          <Tag color={prioriteColor[record.priorite || ""] || "default"}>
            {record.priorite || "normale"}
          </Tag>
        </div>
      ),
    },
    {
      title: "Statut",
      dataIndex: "statut",
      key: "statut",
      render: (value: string, record: DemandeDepense) => {
        const displayStatus = normalizeDemandeStatus(value);
        const hasFacture = hasRegisteredFacture(record);

        return (
          <Space size={[6, 6]} wrap>
            <Tag color={statutColor[displayStatus] || "default"}>
              {statutLabel[displayStatus] || displayStatus || "—"}
            </Tag>
            {displayStatus === "brouillon" && hasFacture ? (
              <Tag color="cyan">Facture enregistrée</Tag>
            ) : null}
          </Space>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      render: (_value: unknown, record: DemandeDepense) => {
        const displayStatus = normalizeDemandeStatus(record.statut);
        const hasFacture = hasRegisteredFacture(record);
        const canEdit = displayStatus === "brouillon" && !hasFacture;
        const canDelete = displayStatus === "brouillon" && !hasFacture;

        return (
          <Space size={[6, 8]} wrap>
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => openDetails(record)}
              className={openActionButtonClass}
            >
              Voir
            </Button>
            {displayStatus === "brouillon" && !hasFacture ? (
              <Button
                size="small"
                icon={<PaperClipOutlined />}
                onClick={() => openApprove(record)}
                loading={approving && workflowTargetId === record.id}
                className={factureActionButtonClass}
              >
                Facture
              </Button>
            ) : null}
            {displayStatus === "brouillon" && hasFacture ? (
              <Button
                size="small"
                icon={<WalletOutlined />}
                onClick={() => openPayment(record, "list")}
                className={payActionButtonClass}
              >
                Payer
              </Button>
            ) : null}
            {canEdit ? (
              <Button
                size="small"
                icon={<EditOutlined />}
                onClick={() => openEdit(record)}
                className={editActionButtonClass}
              >
                Éditer
              </Button>
            ) : null}
            {canDelete ? (
              <Popconfirm
                title="Supprimer ce besoin ?"
                okText="Oui"
                cancelText="Non"
                onConfirm={() => handleDelete(record.id)}
              >
                <Button
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                  loading={deleting}
                  className={deleteActionButtonClass}
                >
                  Suppr.
                </Button>
              </Popconfirm>
            ) : null}
          </Space>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 p-6">
      {!detailRecordId ? (
        <>
          <div className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 px-5 py-4 shadow-[0_18px_56px_rgba(15,23,42,0.16)]">
            <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="pointer-events-none absolute left-0 top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-2xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur">
                  <FileAddOutlined />
                  Gestion des besoins
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  Besoins
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                  Suivi mono-utilisateur des besoins, de la création à la facturation puis au paiement,
                  avec une lecture plus professionnelle, plus claire et plus visible.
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
                    Besoins visibles
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">{filtered.length}</p>
                  <p className="mt-2 text-xs text-slate-500">Total base: {data?.total ?? 0}</p>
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
                  <p className="mt-2 text-2xl font-semibold text-slate-950">{formatMoney(visibleMontant)}</p>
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
                    En préparation
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">{brouillonsCount}</p>
                  <p className="mt-2 text-xs text-slate-500">Urgents visibles: {urgentesCount}</p>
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
                    Dossiers finalisés
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-950">{payeesCount}</p>
                  <p className="mt-2 text-xs text-slate-500">Avec pièce jointe: {piecesCount}</p>
                </div>
                <div className="rounded-2xl bg-indigo-50 p-3 text-indigo-700">
                  <PaperClipOutlined />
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
                      Répertoire des besoins
                    </span>
                    <span className="block text-xs font-medium text-slate-500">
                      Vue structurée avec lecture rapide du besoin, du cadre et du statut.
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Input
                      prefix={<SearchOutlined />}
                      placeholder="Rechercher numéro, type, statut ou demandeur"
                      allowClear
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-full xl:w-[340px]"
                    />
                    <Button
                      type="primary"
                      icon={<FileAddOutlined />}
                      onClick={openNew}
                      className={gradientActionButtonClass}
                    >
                      Nouveau besoin
                    </Button>
                  </div>
                </div>
              </div>
            }
          >
            <div className="mb-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                {filtered.length} affiché{filtered.length > 1 ? "s" : ""}
              </span>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                {brouillonsCount} en préparation
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                {payeesCount} payés
              </span>
              <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
                {piecesCount} avec pièce jointe
              </span>
            </div>

            <Table
              rowKey="id"
              dataSource={filtered}
              columns={columns}
              loading={isFetching}
              size="middle"
              className={tableClassName}
              rowClassName={(record: DemandeDepense, index: number) =>
                `${index % 2 === 0 ? "bg-white" : "bg-slate-50/40"} ${record.priorite === "urgente" ? "ring-1 ring-red-100" : ""}`
              }
              pagination={{
                pageSize: 10,
                showSizeChanger: false,
                showTotal: (total) => `${total} besoin(s)`,
              }}
              locale={{
                emptyText: (
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      Aucun besoin trouvé
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ajuste la recherche ou crée un nouveau besoin.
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
                  <FileAddOutlined />
                  Fiche besoin
                </div>
                <Title level={3} style={{ margin: 0, color: "#f8fafc" }}>
                  {activeDetailDemande?.numeroDemande || "Besoin"}
                </Title>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200/85">
                    Vue détaillée du besoin avec son workflow, la facture liée, les paiements et les
                  informations du demandeur dans un espace de travail plus lisible.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Tag color={typeColor[activeDetailDemande?.typeDepense || ""] || "default"}>
                    {typeLabel[activeDetailDemande?.typeDepense || ""] ||
                      activeDetailDemande?.typeDepense ||
                      "Autre"}
                  </Tag>
                  <Tag color={prioriteColor[activeDetailDemande?.priorite || ""] || "default"}>
                    {activeDetailDemande?.priorite || "normale"}
                  </Tag>
                  <Tag color={statutColor[activeDetailStatus] || "default"}>
                    {statutLabel[activeDetailStatus] ||
                      activeDetailStatus ||
                      "—"}
                  </Tag>
                  {activeDetailStatus === "brouillon" && activeDetailHasFacture ? (
                    <Tag color="cyan">Facture enregistrée</Tag>
                  ) : null}
                </div>
              </div>

              <Space wrap>
                <Button icon={<ArrowLeftOutlined />} onClick={returnToList} className={darkGlassButtonClass}>
                  Retour aux besoins
                </Button>
                {activeDetailStatus === "brouillon" && !activeDetailHasFacture ? (
                  <Button
                    icon={<PaperClipOutlined />}
                    onClick={() => activeDetailDemande && openApprove(activeDetailDemande)}
                    loading={approving && workflowTargetId === activeDetailDemande?.id}
                    className={darkGlassButtonClass}
                  >
                    Joindre la facture
                  </Button>
                ) : null}
                {activeDetailStatus === "brouillon" && activeDetailHasFacture ? (
                  <Button
                    icon={<WalletOutlined />}
                    onClick={() => activeDetailDemande && openPayment(activeDetailDemande, "detail")}
                    className={darkGlassButtonClass}
                  >
                    Payer
                  </Button>
                ) : null}
                {activeDetailDemande && activeDetailStatus === "brouillon" && !activeDetailHasFacture ? (
                  <Button
                    icon={<EditOutlined />}
                    onClick={() => openEdit(activeDetailDemande)}
                    className="rounded-full border-0 bg-white text-slate-900 shadow-sm hover:!bg-slate-100"
                  >
                    Modifier
                  </Button>
                ) : null}
              </Space>
            </div>
          </div>

          {detailLoading && !detailDemande ? (
            <Card className={`border-0 ${surfaceCardClass}`}>
              <Text type="secondary">Chargement des détails...</Text>
            </Card>
          ) : activeDetailDemande ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Montant demandé
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-slate-950">
                        {formatMoney(activeDetailDemande.montant)}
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
                        Montant payé
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-slate-950">
                        {formatMoney(activeDetailDemande.montantPaye)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                      <CheckCircleOutlined />
                    </div>
                  </div>
                </div>

                <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Reste à couvrir
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-slate-950">
                        {formatMoney(detailMontantRestant)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">
                      <SafetyOutlined />
                    </div>
                  </div>
                </div>

                <div className="rounded-[22px] border border-slate-200 bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Documents et paiements
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-slate-950">
                        {detailFactures.length} / {detailPaiements.length}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">Factures / paiements</p>
                    </div>
                    <div className="rounded-2xl bg-indigo-50 p-3 text-indigo-700">
                      <PaperClipOutlined />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
                <Card
                  className={`border-0 ${surfaceCardClass}`}
                  title={
                    <div>
                      <span className="block text-base font-semibold text-slate-900">
                        Informations générales
                      </span>
                      <span className="block text-xs font-medium text-slate-500">
                        Données métier, dates clés et éléments de suivi du besoin.
                      </span>
                    </div>
                  }
                >
                  <Descriptions bordered size="small" column={1} labelStyle={{ width: "36%", fontWeight: 600 }}>
                    <Descriptions.Item label="Numéro">
                      {activeDetailDemande.numeroDemande || "—"}
                    </Descriptions.Item>
                    <Descriptions.Item label="Type de dépense">
                      {typeLabel[activeDetailDemande.typeDepense] || activeDetailDemande.typeDepense || "—"}
                    </Descriptions.Item>
                    <Descriptions.Item label="Priorité">
                      {activeDetailDemande.priorite || "—"}
                    </Descriptions.Item>
                    <Descriptions.Item label="Statut">
                      {statutLabel[activeDetailStatus] || activeDetailStatus || "—"}
                    </Descriptions.Item>
                    <Descriptions.Item label="Utilisateur de suivi">
                      {activeDetailDemande.approbateur?.username || "—"}
                    </Descriptions.Item>
                    <Descriptions.Item label="Date demande">
                      {formatDate(activeDetailDemande.dateDemande)}
                    </Descriptions.Item>
                    <Descriptions.Item label="Date de facturation">
                      {formatDate(activeDetailDemande.dateValidation)}
                    </Descriptions.Item>
                    <Descriptions.Item label="Date paiement">
                      {formatDateTime(activeDetailDemande.datePaiement)}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>

                <Card
                  className={`border-0 ${surfaceCardClass}`}
                  title={
                    <div>
                      <span className="block text-base font-semibold text-slate-900">
                        Demandeur
                      </span>
                      <span className="block text-xs font-medium text-slate-500">
                        Identité et rattachement du porteur du besoin.
                      </span>
                    </div>
                  }
                >
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Identité
                      </p>
                      <p className="mt-3 text-base font-semibold text-slate-900">
                        {getDemandeurLabel(activeDetailDemande)}
                      </p>
                    </div>

                    <Descriptions bordered size="small" column={1} labelStyle={{ width: "42%", fontWeight: 600 }}>
                      <Descriptions.Item label={<Space><UserOutlined /> Téléphone</Space>}>
                        {activeDetailDemande.demandeur?.telephone || "—"}
                      </Descriptions.Item>
                      <Descriptions.Item label={<Space><TeamOutlined /> Département</Space>}>
                        {activeDetailDemande.demandeur?.departement || "—"}
                      </Descriptions.Item>
                      <Descriptions.Item label={<Space><TeamOutlined /> Poste</Space>}>
                        {activeDetailDemande.demandeur?.poste || "—"}
                      </Descriptions.Item>
                    </Descriptions>
                  </div>
                </Card>
              </div>

              <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
                <Card
                  className={`border-0 ${surfaceCardClass}`}
                  title={
                    <div>
                      <span className="block text-base font-semibold text-slate-900">
                        Description et observations
                      </span>
                      <span className="block text-xs font-medium text-slate-500">
                        Motif du besoin et notes internes liées au traitement.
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
                        {activeDetailDemande.description || "Aucune description fournie"}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Observations internes
                      </p>
                      <p className="mt-3 text-sm leading-6 text-slate-700">
                        {activeDetailDemande.observations || "Aucune observation interne."}
                      </p>
                    </div>
                  </div>
                </Card>

                <Card
                  className={`border-0 ${surfaceCardClass}`}
                  title={
                    <div>
                      <span className="block text-base font-semibold text-slate-900">
                        Pièces jointes
                      </span>
                      <span className="block text-xs font-medium text-slate-500">
                        Accès rapide au justificatif initial et aux pièces de facture.
                      </span>
                    </div>
                  }
                >
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Justificatif initial
                      </p>
                      <div className="mt-3">
                        {getFileUrl(activeDetailDemande.justification) ? (
                          <a
                            href={getFileUrl(activeDetailDemande.justification) || "#"}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-sm font-medium text-cyan-700 hover:text-cyan-800"
                          >
                            <PaperClipOutlined />
                            <span>{getFileName(activeDetailDemande.justification)}</span>
                            <EyeOutlined />
                          </a>
                        ) : (
                          <Text type="secondary">Aucun justificatif initial</Text>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        Dernière facture liée
                      </p>
                      <div className="mt-3 text-sm text-slate-700">
                        {detailFactures[0] ? (
                          <Space direction="vertical" size={4}>
                            <Text strong>{detailFactures[0].numeroFacture}</Text>
                            <Text type="secondary">
                              {detailFactures[0].nomFournisseur || "Fournisseur non renseigné"}
                            </Text>
                            {getFileUrl(detailFactures[0].ficheDocument) ? (
                              <a
                                href={getFileUrl(detailFactures[0].ficheDocument) || "#"}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 text-sm font-medium text-cyan-700 hover:text-cyan-800"
                              >
                                <PaperClipOutlined />
                                <span>{getFileName(detailFactures[0].ficheDocument)}</span>
                                <EyeOutlined />
                              </a>
                            ) : null}
                          </Space>
                        ) : (
                          <Text type="secondary">Aucune facture enregistrée</Text>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              <Card
                className={`border-0 ${surfaceCardClass}`}
                title={
                  <div>
                    <span className="block text-base font-semibold text-slate-900">
                      Historique des factures
                    </span>
                    <span className="block text-xs font-medium text-slate-500">
                      Factures liées au traitement de ce besoin.
                    </span>
                  </div>
                }
              >
                {detailFactures.length > 0 ? (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {detailFactures.map((facture) => (
                      <Card
                        key={facture.id}
                        className="rounded-[22px] border border-slate-200 shadow-sm"
                        size="small"
                      >
                        <Space direction="vertical" size={6} style={{ width: "100%" }}>
                          <Space wrap>
                            <Text strong>{facture.numeroFacture}</Text>
                            <Tag color={facture.statut === "payee" ? "green" : "blue"}>
                              {facture.statut}
                            </Tag>
                          </Space>
                          <Text>{facture.nomFournisseur || "Fournisseur non renseigné"}</Text>
                          <Text type="secondary">Date facture: {formatDate(facture.dateFacture)}</Text>
                          <Text type="secondary">Échéance: {formatDate(facture.dateEcheance)}</Text>
                          <Text type="secondary">Montant HT: {formatMoney(facture.montant)}</Text>
                          <Text type="secondary">TVA: {formatMoney(facture.tva)}</Text>
                          <Text type="secondary">
                            Montant total: {formatMoney(facture.montantTotal || facture.montant)}
                          </Text>
                          <Text type="secondary">Montant payé: {formatMoney(facture.montantPaye)}</Text>
                          <Text type="secondary">
                            Adresse fournisseur: {facture.adresseFournisseur || "—"}
                          </Text>
                          <Text type="secondary">Observations: {facture.observations || "—"}</Text>
                          {getFileUrl(facture.ficheDocument) ? (
                            <a
                              href={getFileUrl(facture.ficheDocument) || "#"}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 text-sm font-medium text-cyan-700 hover:text-cyan-800"
                            >
                              <PaperClipOutlined />
                              <span>{getFileName(facture.ficheDocument)}</span>
                              <EyeOutlined />
                            </a>
                          ) : null}
                        </Space>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Aucune facture enregistrée" />
                )}
              </Card>

              <Card
                className={`border-0 ${surfaceCardClass}`}
                title={
                  <div>
                    <span className="block text-base font-semibold text-slate-900">
                      Historique des paiements
                    </span>
                    <span className="block text-xs font-medium text-slate-500">
                      Paiements effectués et état de la caisse utilisée.
                    </span>
                  </div>
                }
              >
                {detailPaiements.length > 0 ? (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {detailPaiements.map((paiement) => (
                      <Card
                        key={paiement.id}
                        className="rounded-[22px] border border-slate-200 shadow-sm"
                        size="small"
                      >
                        <Space direction="vertical" size={6} style={{ width: "100%" }}>
                        <Space wrap>
                            <Text strong>{paiement.numeroPaiement}</Text>
                            <Tag color={paiement.statut === "valide" ? "green" : "default"}>
                              {paiement.statut}
                            </Tag>
                            <Tag color="geekblue">{paiement.typePaiement || "—"}</Tag>
                          </Space>
                          <Text>Montant: {formatMoney(paiement.montant)}</Text>
                          <Text type="secondary">
                            Source: {getPaiementSourceLabel(paiement)}
                          </Text>
                          <Text type="secondary">
                            Statut source: {getPaiementSourceStatusLabel(paiement)}
                          </Text>
                          <Text type="secondary">
                            {getPaiementSourceAvailabilityLabel(paiement)}: {formatMoney(paiement.montantAvailable)}
                          </Text>
                          <Text type="secondary">Date paiement: {formatDateTime(paiement.datePaiement)}</Text>
                          <Text type="secondary">Référence: {paiement.referenceBancaire || "—"}</Text>
                          <Text type="secondary">Motif rejet: {paiement.motifRejection || "—"}</Text>
                          <Text type="secondary">Observations: {paiement.observations || "—"}</Text>
                        </Space>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Aucun paiement enregistré" />
                )}
              </Card>
            </>
          ) : (
            <Card className={`border-0 ${surfaceCardClass}`}>
              <Empty description="Impossible de charger les détails du besoin" />
            </Card>
          )}
        </>
      )}

      <Modal
        open={approvalOpen}
        onCancel={resetApprovalModal}
        footer={null}
        title={
          approvalRecord?.numeroDemande
            ? `Facturer ${approvalRecord.numeroDemande}`
            : "Enregistrer la facture"
        }
        destroyOnClose
      >
        <Space direction="vertical" size={16} style={{ width: "100%" }}>
          {approvalRecord ? (
            <Card size="small" style={{ background: "#fafafa" }}>
              <Space direction="vertical" size={4} style={{ width: "100%" }}>
                <Text strong>{approvalRecord.numeroDemande}</Text>
                <Text>{getDemandeurLabel(approvalRecord)}</Text>
                <Text type="secondary">
                  Montant actuel: {formatMoney(approvalRecord.montant)}
                </Text>
                <Text type="secondary">
                  Statut actuel: {statutLabel[normalizeDemandeStatus(approvalRecord.statut)] || normalizeDemandeStatus(approvalRecord.statut)}
                </Text>
              </Space>
            </Card>
          ) : null}

          <Alert
            type="info"
            showIcon
            message="Facture obligatoire avant paiement"
            description="Saisissez ici les informations de facture. La pièce jointe est facultative si l'upload ne fonctionne pas, mais la facture doit exister avant le paiement."
          />

          <Form layout="vertical" form={approvalForm} onFinish={handleApproveWorkflow}>
            <Form.Item
              name="nomFournisseur"
              label="Fournisseur"
              rules={[{ required: true, message: "Le fournisseur est requis" }]}
            >
              <Input placeholder="Ex: Fournitures Bureau SARL" />
            </Form.Item>

            <Form.Item name="numeroFacture" label="Numéro de facture">
              <Input placeholder="Ex: FAC-2026-001" />
            </Form.Item>

            <Form.Item
              name="dateFacture"
              label="Date de facture"
              rules={[
                { required: true, message: "La date de facture est requise" },
                () => ({
                  validator(_, value) {
                    if (!value || !approvalMinDate) return Promise.resolve();
                    const dateValue = String(value).slice(0, 10);
                    if (dateValue < approvalMinDate) {
                      return Promise.reject(
                        new Error("La date de facture ne peut pas être antérieure à la date de demande")
                      );
                    }
                    return Promise.resolve();
                  },
                }),
              ]}
            >
              <Input type="date" min={approvalMinDate || undefined} />
            </Form.Item>

            <Form.Item
              name="montantFacture"
              label="Montant facturé"
              rules={[{ required: true, message: "Le montant facturé est requis" }]}
            >
              <NumericInput
                min={0.01}
                precision={2}
                style={{ width: "100%" }}
                placeholder="Ex: 25000"
              />
            </Form.Item>

            <Form.Item name="observationsFacture" label="Observations facture">
              <Input.TextArea rows={3} placeholder="Commentaire interne sur la facture" />
            </Form.Item>

            <Form.Item label="Facture (jpg/png/pdf, max 5 Mo, facultative)">
              <Dragger
                beforeUpload={(currentFile) => {
                  const ok = ["image/jpeg", "image/png", "application/pdf"].includes(currentFile.type);
                  if (!ok) {
                    message.error("Formats autorisés pour la facture: jpg, png, pdf");
                    return Upload.LIST_IGNORE;
                  }
                  if (currentFile.size > 5 * 1024 * 1024) {
                    message.error("Taille maximale 5 Mo");
                    return Upload.LIST_IGNORE;
                  }
                  setApprovalFile(currentFile as File);
                  setApprovalUploadList([
                    {
                      uid: currentFile.uid,
                      name: currentFile.name,
                      status: "done",
                      size: currentFile.size,
                    },
                  ]);
                  return false;
                }}
                onRemove={() => {
                  setApprovalFile(null);
                  setApprovalUploadList([]);
                  return true;
                }}
                maxCount={1}
                accept=".jpg,.jpeg,.png,.pdf"
                fileList={approvalUploadList}
                >
                  <p className="ant-upload-drag-icon">
                    <InboxOutlined />
                  </p>
                <p className="ant-upload-text">Glissez-déposez la facture ici, ou laissez vide</p>
                <p className="ant-upload-hint">
                  La facture peut être enregistrée sans fichier si nécessaire. La pièce jointe reste utile pour l'archivage.
                </p>
              </Dragger>
            </Form.Item>

            <Form.Item>
              <Space style={{ width: "100%", justifyContent: "flex-end" }}>
                <Button onClick={resetApprovalModal}>Annuler</Button>
                <Button type="primary" htmlType="submit" loading={approving}>
                  Enregistrer la facture
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Space>
      </Modal>

      <Modal
        open={paymentOpen}
        onCancel={resetPaymentModal}
        footer={null}
        title={payingRecord?.numeroDemande ? `Payer ${payingRecord.numeroDemande}` : "Payer le besoin"}
        destroyOnClose
      >
        <Space direction="vertical" size={16} style={{ width: "100%" }}>
          {payingRecord ? (
            <Card size="small" style={{ background: "#fafafa" }}>
              <Space direction="vertical" size={4} style={{ width: "100%" }}>
                <Text strong>{payingRecord.numeroDemande}</Text>
                <Text>{getDemandeurLabel(payingRecord)}</Text>
                <Text type="secondary">
                  Montant facture à payer: {formatMoney(paymentAmount)}
                </Text>
                <Text type="secondary">
                  Statut actuel: {statutLabel[normalizeDemandeStatus(payingRecord.statut)] || normalizeDemandeStatus(payingRecord.statut)}
                </Text>
              </Space>
            </Card>
          ) : null}

          {paymentDetailLoading ? (
            <Text type="secondary">Chargement de la facture liée...</Text>
          ) : paymentFacture ? (
            <Card size="small" style={{ background: "#f8ffed", borderColor: "#b7eb8f" }}>
              <Space direction="vertical" size={4} style={{ width: "100%" }}>
                <Text strong>Facture liée à ce besoin</Text>
                <Text>Numéro: {paymentFacture.numeroFacture || "—"}</Text>
                <Text>Fournisseur: {paymentFacture.nomFournisseur || "—"}</Text>
                <Text>Montant: {formatMoney(paymentFacture.montantTotal || paymentFacture.montant)}</Text>
                <Text>Statut facture: {paymentFacture.statut || "—"}</Text>
                {getFileUrl(paymentFacture.ficheDocument) ? (
                  <a
                    href={getFileUrl(paymentFacture.ficheDocument) || "#"}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Space size={6}>
                      <PaperClipOutlined />
                      <span>{getFileName(paymentFacture.ficheDocument)}</span>
                      <EyeOutlined />
                    </Space>
                  </a>
                ) : null}
              </Space>
            </Card>
          ) : (
            <Alert
              type="warning"
              showIcon
              message="Aucune facture trouvée"
              description="Ajoutez la facture sur le besoin avant de lancer le paiement."
            />
          )}

          <Form layout="vertical" form={paymentForm} onFinish={handlePaySubmit}>
            <Form.Item
              name="sourceType"
              label="Source du paiement"
              rules={[{ required: true, message: "Choisir une source" }]}
            >
              <Select
                placeholder="Sélectionner la source réelle d'argent"
                onChange={() =>
                  paymentForm.setFieldsValue({
                    caisseId: undefined,
                    compteId: undefined,
                    chequeId: undefined,
                    referenceBancaire: undefined,
                  })
                }
                options={[
                  { value: "caisse", label: "Caisse" },
                  { value: "compte", label: "Compte bancaire" },
                  { value: "cheque", label: "Chèque disponible" },
                ]}
              />
            </Form.Item>

            {selectedPaymentSourceType === "caisse" ? (
              <Form.Item
                name="caisseId"
                label="Caisse de paiement"
                rules={[{ required: true, message: "Choisir une caisse" }]}
              >
                <Select
                  placeholder="Sélectionner une caisse"
                  options={caisses.map((c) => ({
                    value: c.id,
                    label: `${c.nom} (${formatMoney(c.soldeActuel)})`,
                  }))}
                />
              </Form.Item>
            ) : null}

            {selectedPaymentSourceType === "compte" ? (
              <Form.Item
                name="compteId"
                label="Compte bancaire"
                rules={[{ required: true, message: "Choisir un compte bancaire" }]}
              >
                <Select
                  placeholder="Sélectionner un compte actif"
                  options={comptes.map((compte) => ({
                    value: compte.id,
                    label: `${compte.numeroCompte} - ${compte.banque?.nom || "Banque"} (${formatMoney(compte.solde)})`,
                  }))}
                />
              </Form.Item>
            ) : null}

            {selectedPaymentSourceType === "cheque" ? (
              <Form.Item
                name="chequeId"
                label="Chèque disponible"
                rules={[{ required: true, message: "Choisir un chèque" }]}
              >
                <Select
                  placeholder="Sélectionner un chèque encaissé disponible"
                  options={availableCheques.map((cheque) => ({
                    value: cheque.id,
                    label: `${cheque.numeroCheque} - ${cheque.banque?.nom || "Banque"} - Disponible ${formatMoney(cheque.montantDisponible)}`,
                  }))}
                />
              </Form.Item>
            ) : null}

            {selectedPaymentCaisse && selectedPaymentSourceType === "caisse" ? (
              <Alert
                type={paymentSourceInsufficient ? "warning" : "success"}
                showIcon
                message={
                  paymentSourceInsufficient
                    ? `Solde insuffisant dans ${selectedPaymentCaisse.nom}`
                    : `Solde disponible dans ${selectedPaymentCaisse.nom}`
                }
                description={
                  paymentSourceInsufficient
                    ? `Disponible ${formatMoney(selectedPaymentCaisse.soldeActuel)}. Veuillez alimenter la caisse avant de payer ce besoin.`
                    : `Disponible ${formatMoney(selectedPaymentCaisse.soldeActuel)} pour une facture de ${formatMoney(paymentAmount)}.`
                }
              />
            ) : null}

            {selectedPaymentCompte && selectedPaymentSourceType === "compte" ? (
              <Alert
                type={paymentSourceInsufficient ? "warning" : "success"}
                showIcon
                message={
                  paymentSourceInsufficient
                    ? `Solde insuffisant dans le compte ${selectedPaymentCompte.numeroCompte}`
                    : `Solde disponible dans le compte ${selectedPaymentCompte.numeroCompte}`
                }
                description={
                  paymentSourceInsufficient
                    ? `Disponible ${formatMoney(selectedPaymentCompte.solde)}. Sélectionnez un autre compte ou approvisionnez celui-ci.`
                    : `Disponible ${formatMoney(selectedPaymentCompte.solde)} pour une facture de ${formatMoney(paymentAmount)}.`
                }
              />
            ) : null}

            {selectedPaymentCheque && selectedPaymentSourceType === "cheque" ? (
              <Alert
                type={paymentSourceInsufficient ? "warning" : "success"}
                showIcon
                message={
                  paymentSourceInsufficient
                    ? `Montant insuffisant sur le chèque ${selectedPaymentCheque.numeroCheque}`
                    : `Montant disponible sur le chèque ${selectedPaymentCheque.numeroCheque}`
                }
                description={
                  paymentSourceInsufficient
                    ? `Disponible ${formatMoney(selectedPaymentCheque.montantDisponible)}. Choisissez un autre chèque.`
                    : `Disponible ${formatMoney(selectedPaymentCheque.montantDisponible)} pour une facture de ${formatMoney(paymentAmount)}.`
                }
              />
            ) : null}

            <Form.Item
              name="referenceBancaire"
              label={
                selectedPaymentSourceType === "compte"
                  ? "Référence de virement"
                  : "Référence paiement"
              }
              rules={[
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (getFieldValue("sourceType") !== "compte") {
                      return Promise.resolve();
                    }
                    if (typeof value === "string" && value.trim().length >= 3) {
                      return Promise.resolve();
                    }
                    return Promise.reject(
                      new Error("La référence de virement est obligatoire pour un paiement par compte")
                    );
                  },
                }),
              ]}
            >
              <Input
                placeholder={
                  selectedPaymentSourceType === "compte"
                    ? "Ex: Référence de virement bancaire"
                    : "Ex: Référence interne ou bancaire"
                }
              />
            </Form.Item>

            <Form.Item name="observationsPaiement" label="Observations paiement">
              <Input.TextArea rows={3} placeholder="Commentaire interne sur le paiement" />
            </Form.Item>

            <Form.Item>
              <Space style={{ width: "100%", justifyContent: "flex-end" }}>
                <Button onClick={resetPaymentModal}>Annuler</Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={paying}
                  disabled={
                    paymentSourceInsufficient ||
                    !paymentFacture ||
                    (selectedPaymentSourceType === "caisse" && caisses.length === 0) ||
                    (selectedPaymentSourceType === "compte" && comptes.length === 0) ||
                    (selectedPaymentSourceType === "cheque" && availableCheques.length === 0)
                  }
                >
                  Valider le paiement
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Space>
      </Modal>

      <Modal
        open={modalOpen}
        onCancel={resetCreateEditModal}
        footer={null}
        title={editing ? "Modifier le besoin" : "Nouveau besoin"}
        destroyOnClose
      >
        <Form
          layout="vertical"
          form={form}
          onFinish={handleSubmit}
          initialValues={{ typeDepense: "autre", priorite: "normale" }}
        >
          <Form.Item
            name="demandeurId"
            label="Demandeur"
            rules={[{ required: true, message: "Choisir un demandeur" }]}
          >
            <Select
              placeholder="Sélectionner"
              options={demandeurs.map((d) => ({
                value: d.id,
                label: `${d.prenom} ${d.nom}`,
              }))}
            />
          </Form.Item>
          <Form.Item name="typeDepense" label="Type de dépense" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "fournitures", label: "Fournitures" },
                { value: "transport", label: "Transport" },
                { value: "carburant", label: "Carburant" },
                { value: "maintenance", label: "Maintenance" },
                { value: "salaire", label: "Salaire" },
                { value: "autre", label: "Autre" },
              ]}
            />
          </Form.Item>
          <Form.Item name="siteId" label="Site d'exploitation">
            <Select
              allowClear
              placeholder="Associer ce besoin à un site"
              options={siteOptions}
            />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="priorite" label="Priorité">
            <Select
              options={[
                { value: "basse", label: "Basse" },
                { value: "normale", label: "Normale" },
                { value: "haute", label: "Haute" },
                { value: "urgente", label: "Urgente" },
              ]}
            />
          </Form.Item>
          <Form.Item label="Justificatif (jpg/png/pdf, max 2 Mo)">
            {editing && editing.justification ? (
              <div style={{ marginBottom: 8 }}>
                Actuel:{" "}
                <a
                  href={getFileUrl(editing.justification) || "#"}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Space size={6}>
                    <PaperClipOutlined />
                    <span>{getFileName(editing.justification)}</span>
                    <EyeOutlined />
                  </Space>
                </a>
              </div>
            ) : null}
            <Upload
              beforeUpload={(currentFile) => {
                const ok = ["image/jpeg", "image/png", "application/pdf"].includes(currentFile.type);
                if (!ok) {
                  message.error("Formats autorisés: jpg, png, pdf");
                  return Upload.LIST_IGNORE;
                }
                if (currentFile.size > 2 * 1024 * 1024) {
                  message.error("Taille maximale 2 Mo");
                  return Upload.LIST_IGNORE;
                }
                setFile(currentFile as File);
                setUploadList([
                  {
                    uid: currentFile.uid,
                    name: currentFile.name,
                    status: "done",
                    size: currentFile.size,
                  },
                ]);
                return false;
              }}
              onRemove={() => {
                setFile(null);
                setUploadList([]);
                return true;
              }}
              maxCount={1}
              accept=".jpg,.jpeg,.png,.pdf"
              fileList={uploadList}
            >
              <Button icon={<InboxOutlined />}>
                {editing ? "Remplacer la pièce jointe" : "Ajouter une pièce jointe"}
              </Button>
            </Upload>
            {file ? (
              <div style={{ color: "#666", marginTop: 8 }}>
                Fichier sélectionné : <strong>{file.name}</strong>
              </div>
            ) : null}
            {editing ? (
              <div style={{ color: "#888", marginTop: 4 }}>
                Laisser vide pour conserver l'existant.
              </div>
            ) : null}
          </Form.Item>
          <Form.Item>
            <Space style={{ width: "100%", justifyContent: "flex-end" }}>
              <Button onClick={resetCreateEditModal}>Annuler</Button>
              <Button type="primary" htmlType="submit" loading={creating || updating}>
                {editing ? "Mettre à jour" : "Enregistrer"}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default BesoinsPage;
