import jsPDF from 'jspdf'
import 'jspdf-autotable'

declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF
    lastAutoTable: { finalY: number }
  }
}

interface PDFConfig {
  title: string
  subtitle?: string
  filename: string
  headers: string[]
  data: (string | number)[][]
  filters?: Record<string, string>
  totals?: Record<string, string | number>
}

export function generatePDF({ title, subtitle, filename, headers, data, filters, totals }: PDFConfig) {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()

  doc.setFillColor(30, 58, 138)
  doc.rect(0, 0, pageWidth, 35, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 14, 18)

  if (subtitle) {
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text(subtitle, 14, 28)
  }

  doc.setTextColor(100, 100, 100)
  doc.setFontSize(9)
  doc.text(`Generado: ${new Date().toLocaleString('es-PE')}`, pageWidth - 14, 18, { align: 'right' })

  let startY = 45

  if (filters && Object.keys(filters).length > 0) {
    doc.setFontSize(9)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(60, 60, 60)
    doc.text('Filtros aplicados:', 14, startY)
    startY += 5

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(80, 80, 80)
    Object.entries(filters).forEach(([key, value]) => {
      doc.text(`${key}: ${value}`, 18, startY)
      startY += 4
    })
    startY += 5
  }

  doc.autoTable({
    head: [headers],
    body: data,
    startY,
    theme: 'striped',
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [40, 40, 40],
    },
    alternateRowStyles: {
      fillColor: [245, 247, 250],
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (data: { pageNumber: number }) => {
      const pageCount = doc.getNumberOfPages()
      doc.setFontSize(8)
      doc.setTextColor(150, 150, 150)
      doc.text(
        `Página ${data.pageNumber} de ${pageCount}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: 'center' }
      )
    },
  })

  const finalY = doc.lastAutoTable?.finalY || startY + 50

  if (totals && Object.keys(totals).length > 0) {
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(30, 58, 138)
    doc.text('Resumen:', 14, finalY + 10)

    let totalY = finalY + 16
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(60, 60, 60)
    doc.setFontSize(9)

    Object.entries(totals).forEach(([key, value]) => {
      doc.text(`${key}: ${value}`, 18, totalY)
      totalY += 5
    })
  }

  doc.save(`${filename}_${new Date().toISOString().split('T')[0]}.pdf`)
}

export function generateSimplePDF(title: string, content: string, filename: string) {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()

  doc.setFillColor(30, 58, 138)
  doc.rect(0, 0, pageWidth, 25, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(16)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 14, 16)

  doc.setTextColor(40, 40, 40)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')

  const splitContent = doc.splitTextToSize(content, pageWidth - 28)
  doc.text(splitContent, 14, 40)

  doc.save(`${filename}_${new Date().toISOString().split('T')[0]}.pdf`)
}
