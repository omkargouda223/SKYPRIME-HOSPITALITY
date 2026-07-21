with open('E:/airport-wow/backend/app/routers/bookings.py', 'r', encoding='utf-8') as f:
    content = f.read()

idx1 = content.find('    tax = calculate_gst(total_amount, airport_state_code, airport_country)')
idx2 = content.find('    try:\n        background_tasks.add_task')

if idx1 != -1 and idx2 != -1:
    before = content[:idx1]
    after = content[idx2:]
    
    new_block = '''    tax = calculate_gst(total_amount, airport_state_code, airport_country)
    invoice_number = generate_invoice_number(db)

    for attempt in range(5):
        try:
            db_booking = BookingModel(
                booking_reference=generate_booking_reference(),
                user_id=str(current_user.id),
                service_id=service_id_str,
                airport_code=booking_in.airport_code.upper(),
                travel_date=booking_in.travel_date,
                passengers=booking_in.passengers,
                passport_number=booking_in.passport_number,
                flight_number=booking_in.flight_number,
                subtotal=tax.subtotal,
                cgst_rate=tax.cgst_rate,
                sgst_rate=tax.sgst_rate,
                igst_rate=tax.igst_rate,
                cgst_amount=tax.cgst_amount,
                sgst_amount=tax.sgst_amount,
                igst_amount=tax.igst_amount,
                tax_amount=tax.tax_amount,
                total_amount=tax.total_amount,
                invoice_number=invoice_number,
                customer_gstin=getattr(booking_in, 'customer_gstin', None),
                vehicle_name=booking_in.vehicle_name,
                zone_name=booking_in.zone_name,
                currency=currency,
                notes=booking_in.notes,
                status="pending",
                payment_status="pending"
            )
            db.add(db_booking)
            db.commit()
            db.refresh(db_booking)
            break
        except IntegrityError as e:
            import traceback
            traceback.print_exc()
            print("IntegrityError:", str(e))
            db.rollback()
            if attempt == 4:
                raise HTTPException(status_code=500, detail="Database conflict generating reference")
            continue
        except Exception as e:
            import traceback
            traceback.print_exc()
            print("Exception:", str(e))
            db.rollback()
            raise HTTPException(status_code=500, detail="Failed to save booking")

    booking_data = {
        'invoice_number': invoice_number,
        'booking_reference': db_booking.booking_reference,
        'travel_date': db_booking.travel_date,
        'customer_email': current_user.email,
        'airport_code': db_booking.airport_code,
        'currency': db_booking.currency,
        'subtotal': float(db_booking.subtotal),
        'tax_amount': float(db_booking.tax_amount),
        'total_amount': float(db_booking.total_amount),
        'service_name': service.name,
        'passengers': db_booking.passengers,
        'customer_gstin': db_booking.customer_gstin
    }

'''
    with open('E:/airport-wow/backend/app/routers/bookings.py', 'w', encoding='utf-8') as f:
        f.write(before + new_block + after)
    print('Fixed bookings.py')
else:
    print('Could not find indices', idx1, idx2)
