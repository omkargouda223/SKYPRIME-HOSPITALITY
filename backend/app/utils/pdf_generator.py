import io
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

def generate_invoice_pdf(booking_data: dict) -> bytes:
    """
    Generates a professional PDF Tax Invoice in memory.
    
    Args:
        booking_data (dict): Contains all booking details (ref, service, amount, tax, etc.)
        
    Returns:
        bytes: The generated PDF file as a byte string.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=18)
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'TitleStyle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#eab308'), # Yellow
        spaceAfter=12
    )
    normal_style = styles['Normal']
    
    elements = []
    
    # Header
    elements.append(Paragraph("SKYPRIME HOSPITALITY", title_style))
    elements.append(Paragraph("Tax Invoice", styles['Heading2']))
    elements.append(Spacer(1, 0.2 * inch))
    
    # Booking & Customer Info
    info_data = [
        ["Invoice Number:", booking_data.get('invoice_number', 'N/A'), "Booking Date:", datetime.now().strftime("%Y-%m-%d")],
        ["Booking Ref:", booking_data.get('booking_reference', 'N/A'), "Travel Date:", str(booking_data.get('travel_date', 'N/A'))],
        ["Customer Email:", booking_data.get('customer_email', 'N/A'), "Airport:", booking_data.get('airport_code', 'N/A')]
    ]
    info_table = Table(info_data, colWidths=[1.2*inch, 2.5*inch, 1.2*inch, 2.5*inch])
    info_table.setStyle(TableStyle([
        ('FONTNAME', (0,0), (-1,-1), 'Helvetica'),
        ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold'),
        ('FONTNAME', (2,0), (2,-1), 'Helvetica-Bold'),
        ('TEXTCOLOR', (0,0), (-1,-1), colors.darkslategray),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 0.4 * inch))
    
    # Line Items
    currency = booking_data.get('currency', 'INR')
    subtotal = booking_data.get('subtotal', 0.0)
    tax_amount = booking_data.get('tax_amount', 0.0)
    total_amount = booking_data.get('total_amount', 0.0)
    
    table_data = [
        ["Description", "Passengers", "Amount"],
        [booking_data.get('service_name', 'Airport Service'), str(booking_data.get('passengers', 1)), f"{currency} {subtotal:.2f}"],
        ["", "Taxes (GST)", f"{currency} {tax_amount:.2f}"],
        ["", "TOTAL", f"{currency} {total_amount:.2f}"]
    ]
    
    t = Table(table_data, colWidths=[4*inch, 1.5*inch, 1.8*inch])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1f2937')), # Dark gray header
        ('TEXTCOLOR', (0,0), (-1,0), colors.whitesmoke),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('ALIGN', (1,0), (-1,-1), 'RIGHT'),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0,0), (-1,0), 12),
        ('TOPPADDING', (0,0), (-1,0), 12),
        ('GRID', (0,0), (-1,-1), 1, colors.lightgrey),
        ('FONTNAME', (1,-1), (-1,-1), 'Helvetica-Bold'), # Bold Total row
        ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor('#f3f4f6')), # Light gray total row
    ]))
    
    elements.append(t)
    elements.append(Spacer(1, 0.6 * inch))
    
    # Footer Notes
    elements.append(Paragraph("Thank you for choosing Skyprime Hospitality.", normal_style))
    if booking_data.get('customer_gstin'):
         elements.append(Paragraph(f"Customer GSTIN: {booking_data.get('customer_gstin')}", normal_style))
    
    doc.build(elements)
    
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
