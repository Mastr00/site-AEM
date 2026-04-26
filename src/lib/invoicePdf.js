// ============================================================
//  invoicePdf.js  —  Génération de facture PDF côté client
//  ----------------------------------------------------------
//  Lazy-loaded depuis InvoicesView (dynamic import) pour ne pas
//  embarquer jsPDF (~150 KB minified) dans le chunk admin tant
//  que personne ne génère de facture.
//
//  Conformité FR (factures association loi 1901, franchise TVA) :
//    - Dénomination, siège, SIREN, RNA, APE en entête
//    - Numéro de facture, date d'émission, date d'échéance
//    - Identité complète client (+ SIRET si société)
//    - Détail des prestations (désignation, qté, PU HT, total HT)
//    - Total HT, TVA (0 €), Total TTC
//    - Mention obligatoire « TVA non applicable, art. 293 B du CGI »
//    - Conditions de paiement
//
//  Référence : article 242 nonies A de l'annexe II au CGI.
// ============================================================

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

// ---------- Identité légale AEM (gelée — ne pas modifier sans mise à jour SIRENE)
export const ORG = {
  name: 'Association des Étudiants Marocains Nice - PACA',
  shortName: 'AEM Nice-PACA',
  address1: '7 Boulevard Auguste Raynaud',
  address2: '06100 Nice, France',
  siren: '103 637 872',
  siret: '103 637 872 00013',
  rna: 'W062020853',
  ape: '94.99Z',
  legalForm: 'Association loi 1901',
  email: 'aem.nice.contact@gmail.com',
  website: 'aemnicepaca.com',
};

// ---------- Helpers
const EUR = (cents) => (cents / 100).toFixed(2).replace('.', ',') + ' €';

// Charge le logo une seule fois et le met en cache (Promise réutilisée).
// Convertit en dataURL pour l'embed dans le PDF.
let logoCache = null;
function loadLogoDataUrl() {
  if (logoCache) return logoCache;
  logoCache = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        resolve({
          data: canvas.toDataURL('image/jpeg', 0.92),
          w: img.naturalWidth,
          h: img.naturalHeight,
        });
      } catch (e) {
        // CORS ou autre — on continue sans logo plutôt que de planter
        console.warn('[invoicePdf] logo load failed', e);
        resolve(null);
      }
    };
    img.onerror = () => {
      console.warn('[invoicePdf] logo image error');
      resolve(null);
    };
    img.src = '/logo.jpeg';
  });
  return logoCache;
}

// Format date FR (dd/mm/yyyy)
const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

// ============================================================
//  Génère le PDF et le télécharge.
//  invoice = {
//    invoice_number, issue_date, due_date,
//    client_name, client_email, client_address, client_siret,
//    line_items: [{description, quantity, unit_price_cents}],
//    subtotal_cents, total_cents, notes
//  }
// ============================================================
export async function generateInvoicePdf(invoice, { download = true } = {}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;

  // ---- Couleurs marque
  const EMERALD = [6, 78, 59];     // #064e3b
  const STONE = [68, 64, 60];      // #44403c
  const GOLD = [202, 138, 4];      // #ca8a04
  const LIGHT = [231, 229, 228];   // #e7e5e4

  // ---- Logo (haut-gauche)
  const logo = await loadLogoDataUrl();
  if (logo) {
    const logoH = 22;
    const logoW = Math.min(28, (logo.w / logo.h) * logoH);
    doc.addImage(logo.data, 'JPEG', margin, margin, logoW, logoH);
  }

  // ---- Bloc identité (haut-gauche, à droite du logo)
  const orgX = margin + 32;
  let y = margin + 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...EMERALD);
  doc.text(ORG.shortName, orgX, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...STONE);
  doc.text(ORG.name, orgX, y); y += 4;
  doc.text(ORG.address1, orgX, y); y += 3.5;
  doc.text(ORG.address2, orgX, y); y += 3.5;
  doc.text(`SIREN ${ORG.siren}  ·  RNA ${ORG.rna}`, orgX, y); y += 3.5;
  doc.text(`${ORG.legalForm}  ·  APE ${ORG.ape}`, orgX, y);

  // ---- Titre FACTURE (haut-droite)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...EMERALD);
  doc.text('FACTURE', pageW - margin, margin + 8, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...STONE);
  doc.text(invoice.invoice_number, pageW - margin, margin + 14, { align: 'right' });

  // ---- Ligne séparatrice
  doc.setDrawColor(...LIGHT);
  doc.setLineWidth(0.3);
  doc.line(margin, margin + 32, pageW - margin, margin + 32);

  // ---- Bloc dates (à droite) + Client (à gauche), sous la séparatrice
  const blockTop = margin + 38;

  // Dates (droite)
  const datesX = pageW - margin - 60;
  doc.setFontSize(9);
  doc.setTextColor(...STONE);
  doc.setFont('helvetica', 'bold');
  doc.text("Date d'émission :", datesX, blockTop);
  doc.text("Date d'échéance :", datesX, blockTop + 5);
  doc.setFont('helvetica', 'normal');
  doc.text(fmtDate(invoice.issue_date), pageW - margin, blockTop, { align: 'right' });
  doc.text(fmtDate(invoice.due_date), pageW - margin, blockTop + 5, { align: 'right' });

  // Client (gauche) — encadré léger
  doc.setFillColor(250, 250, 249);
  doc.setDrawColor(...LIGHT);
  const clientBoxH = 32;
  doc.roundedRect(margin, blockTop - 4, 90, clientBoxH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...GOLD);
  doc.text('FACTURÉ À', margin + 3, blockTop);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...STONE);
  let cy = blockTop + 5;
  doc.text(invoice.client_name, margin + 3, cy);
  cy += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  // Adresse multi-lignes (split sur \n et largeur max)
  const addrLines = doc.splitTextToSize(invoice.client_address || '', 84);
  for (const line of addrLines.slice(0, 3)) {
    doc.text(line, margin + 3, cy);
    cy += 3.8;
  }
  if (invoice.client_siret) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`SIRET : ${invoice.client_siret}`, margin + 3, cy);
    cy += 3.5;
  }
  if (invoice.client_email) {
    doc.setFontSize(8.5);
    doc.text(invoice.client_email, margin + 3, cy);
  }

  // ---- Tableau des lignes
  const items = Array.isArray(invoice.line_items) ? invoice.line_items : [];
  const rows = items.map((it, i) => [
    String(i + 1),
    it.description || '—',
    String(it.quantity || 0),
    EUR(it.unit_price_cents || 0),
    EUR((it.unit_price_cents || 0) * (it.quantity || 0)),
  ]);

  autoTable(doc, {
    startY: blockTop + clientBoxH + 6,
    head: [['#', 'Désignation', 'Qté', 'PU HT', 'Total HT']],
    body: rows,
    theme: 'plain',
    margin: { left: margin, right: margin },
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      cellPadding: { top: 3, right: 3, bottom: 3, left: 3 },
      textColor: STONE,
      lineColor: LIGHT,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: EMERALD,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'left',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 16, halign: 'right' },
      3: { cellWidth: 26, halign: 'right' },
      4: { cellWidth: 30, halign: 'right' },
    },
    didDrawPage: () => {}, // évite le default header sur les pages suivantes
  });

  // ---- Totaux (sous le tableau, à droite)
  const afterTableY = doc.lastAutoTable.finalY + 4;
  const totalsX = pageW - margin - 70;
  const totalsW = 70;

  doc.setFontSize(9.5);
  doc.setTextColor(...STONE);

  // Sous-total HT
  doc.setFont('helvetica', 'normal');
  doc.text('Sous-total HT', totalsX, afterTableY + 5);
  doc.text(EUR(invoice.subtotal_cents), totalsX + totalsW, afterTableY + 5, { align: 'right' });

  // TVA (toujours 0 — franchise)
  doc.text('TVA (non applicable)', totalsX, afterTableY + 10);
  doc.text('0,00 €', totalsX + totalsW, afterTableY + 10, { align: 'right' });

  // Séparateur
  doc.setDrawColor(...LIGHT);
  doc.line(totalsX, afterTableY + 13, totalsX + totalsW, afterTableY + 13);

  // Total TTC
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...EMERALD);
  doc.text('Net à payer', totalsX, afterTableY + 19);
  doc.text(EUR(invoice.total_cents), totalsX + totalsW, afterTableY + 19, { align: 'right' });

  // ---- Mentions légales obligatoires
  let mentionY = afterTableY + 30;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(...STONE);
  doc.text('TVA non applicable, art. 293 B du CGI', margin, mentionY);
  mentionY += 4;

  // Conditions / notes libres
  if (invoice.notes && invoice.notes.trim()) {
    mentionY += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...STONE);
    doc.text('Conditions de paiement', margin, mentionY);
    mentionY += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const notesLines = doc.splitTextToSize(invoice.notes, pageW - 2 * margin);
    for (const line of notesLines) {
      // Nouveau page si on déborde
      if (mentionY > pageH - 25) {
        doc.addPage();
        mentionY = margin;
      }
      doc.text(line, margin, mentionY);
      mentionY += 3.8;
    }
  }

  // ---- Footer (toutes les pages)
  const pageCount = doc.internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setDrawColor(...LIGHT);
    doc.line(margin, pageH - 15, pageW - margin, pageH - 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...STONE);
    doc.text(
      `${ORG.shortName} · ${ORG.address1}, ${ORG.address2} · SIREN ${ORG.siren} · ${ORG.email}`,
      pageW / 2,
      pageH - 10,
      { align: 'center' },
    );
    doc.text(`Page ${p} / ${pageCount}`, pageW - margin, pageH - 6, { align: 'right' });
  }

  // ---- Sortie
  const filename = `${invoice.invoice_number}.pdf`;
  if (download) {
    doc.save(filename);
  }
  return { blob: doc.output('blob'), filename };
}
