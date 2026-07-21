import urllib.request
import json
import urllib.error
import sys
import os

sys.path.append('.')
from app.database import SessionLocal
from app.models.user import User
from jose import jwt
from app.config import settings

def print_step(msg):
    print('\n' + '='*50)
    print(f'[*] {msg}')
    print('='*50)

def make_request(url, method='GET', data=None, token=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Cookie'] = f'access_token={token}'
    
    if data:
        data = json.dumps(data).encode('utf-8')
        
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        res = urllib.request.urlopen(req)
        body = res.read().decode('utf-8')
        return res.code, json.loads(body) if body else None
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8')
        print(f'[!] HTTP {e.code} Error:', body)
        return e.code, json.loads(body) if body else None
    except Exception as e:
        print(f'[!] Exception:', str(e))
        return 0, None

# Get Admin Token
db = SessionLocal()
admin = db.query(User).filter(User.email == 'admin@airport.com').first()
db.close()
token = jwt.encode({'sub': admin.email}, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

BASE_URL = 'http://localhost:8000/api/v1'

print_step('1. Testing Public Airports API')
code, data = make_request(f'{BASE_URL}/airports/')
print(f'Status: {code}, Airports Count: {len(data) if data else 0}')
assert code == 200
airport_code = data[0]['code']

print_step('2. Testing Public Services API (Indian Airport)')
code, data = make_request(f'{BASE_URL}/services/?airport_code=BLR')
print(f'Status: {code}, Services Count: {len(data) if data else 0}')
assert code == 200
service_id = None
for s in data:
    if 'Meet' in s['name']:
        service_id = s['id']
        print(f"Found Meet & Greet: {s['price']} {s['currency']}")
assert service_id

print_step('3. Testing Public Pricing Options API')
code, data = make_request(f'{BASE_URL}/pricing/?airport_code=BLR')
print(f'Status: {code}')
assert code == 200
print(f"Vehicles: {len(data['vehicles'])}, Zones: {len(data['zones'])}, Packages: {sum(len(p) for p in data['packages'].values())}")

print_step('4. Testing International Scaling (DXB)')
code, data = make_request(f'{BASE_URL}/services/?airport_code=DXB')
for s in data:
    if 'Meet' in s['name']:
        print(f"DXB Meet & Greet: {s['price']} {s['currency']} (Should be in USD)")
assert code == 200

print_step('5. Testing Booking Creation')
booking_payload = {
    'service_id': service_id, 
    'airport_code': 'BLR',
    'travel_date': '2026-10-10',
    'passengers': 2,
    'passport_number': 'A1234567',
    'full_name': 'End to End Tester',
    'country_code': '+91',
    'phone_number': '9999999999',
    'vehicle_name': 'Skyprime Essential',
    'zone_name': 'domestic'
}
code, booking = make_request(f'{BASE_URL}/bookings/', method='POST', data=booking_payload, token=token)
print(f'Status: {code}')
assert code == 201
booking_id = booking['id']
print(f"Booking created! Ref: {booking['booking_reference']}, Total: {booking['total_amount']} {booking['currency']}")

print_step('6. Testing Booking Retrieval')
code, data = make_request(f'{BASE_URL}/bookings/{booking_id}', token=token)
print(f"Status: {code}, Matches? {data['id'] == booking_id}")
assert code == 200

print_step('7. Testing Booking Cancellation')
code, data = make_request(f'{BASE_URL}/bookings/{booking_id}/cancel', method='POST', token=token)
print(f"Status: {code}, New Status: {data['status']}")
assert code == 200
assert data['status'] == 'cancelled'

print_step('8. Testing Admin Pricing Options Update')
code, options = make_request(f'{BASE_URL}/pricing/', token=token)
option_to_update = options['vehicles'][0]['id']
code, data = make_request(f'{BASE_URL}/admin/pricing/options/{option_to_update}', method='PUT', data={'price': 1600}, token=token)
print(f"Status: {code}, New Price: {data['price']}")
assert code == 200

print_step('9. Restore Admin Pricing Option')
make_request(f'{BASE_URL}/admin/pricing/options/{option_to_update}', method='PUT', data={'price': 1500}, token=token)
print('Restored.')

print_step('ALL END-TO-END TESTS PASSED SUCCESSFULLY!')
