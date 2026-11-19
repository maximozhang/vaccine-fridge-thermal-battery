"""Reproduce design screens with the Python standard library. Run in any directory."""
import csv
import math
from datetime import datetime, timedelta
from pathlib import Path
ROOT = Path(__file__).resolve().parent

def discharge(reverse=True, latent=180000, participation=.8, depth=.00487):
    cells, dt = 40, 2
    energy = [0.0] * cells
    mass = 3 * participation / cells
    area = 3 / (770 * depth) * participation / cells
    capacity_rate = 100 / 6.2
    minimum_power, peak_outlet, total = float('inf'), 0, 0
    for time in range(0, 3600, dt):
        order = list(range(cells))
        if reverse and (time // 600) % 2:
            order.reverse()
        def pass_through(fraction):
            rate = capacity_rate * fraction
            temperature = 38
            heat = [0.0] * cells
            for i in order:
                melt = min(1, energy[i] / (mass * latent))
                boundary = 29 + max(0, energy[i] / mass - latent) / 2000
                conductance = area / (.006 + depth * melt / .2)
                heat[i] = rate * (temperature - boundary) * -math.expm1(-conductance / rate)
                temperature -= heat[i] / rate
            return rate * (38 - temperature), heat
        low, high = .000001, 1.0
        for _ in range(15):
            mid = (low + high) / 2
            if pass_through(mid)[0] < 100:
                low = mid
            else:
                high = mid
        power, heat = pass_through(high)
        energy = [v + (q + 5/cells)*dt for v,q in zip(energy,heat)]
        minimum_power = min(minimum_power,power)
        peak_outlet = max(peak_outlet,38-power/capacity_rate)
        total += power * dt / 3600
    return minimum_power, peak_outlet, total

def weather():
    c_air = 1.1*1005*45/3600
    ua = .64/(1/16+.005/.2+.003)
    gain = c_air * -math.expm1(-ua/c_air)
    with (ROOT/'station-observations.csv').open(encoding='utf-8-sig') as stream:
        obs = {(r['station'],r['valid'][:13]): (r['valid'],float(r['tmpc'])) for r in csv.DictReader(stream) if r['tmpc'] not in ('M','')}
    rows = []
    for station in ('WMC','PHX'):
        usable = 120
        for day in range(21,26):
            supplied = min(110,usable)
            available = 0
            for hour in range(10):
                local = datetime(2023,7,day,20)+timedelta(hours=hour)
                utc = local+timedelta(hours=7)
                stamp,temp = obs.get((station,utc.strftime('%Y-%m-%d %H')),('',None))
                q = max(0,gain*(26-temp)-2) if temp is not None else 0
                available += q
                rows.append([station,day,local.isoformat(timespec='hours'),stamp,'' if temp is None else temp,round(q,2)])
            usable=min(120,usable-supplied+available)
            print(station,day,'available/night, morning usable, previous day shortage (Wh)',round(available),round(usable),round(110-supplied))
    return rows

if __name__ == '__main__':
    for reverse,latent in [(False,180000),(True,180000),(True,160000)]:
        print('reverse, latent, min W, max deg C, Wh',reverse,latent,discharge(reverse,latent))
    lower, upper = .004,.006
    for _ in range(13):
        trial = (lower+upper)/2
        if discharge(depth=trial)[0] >= 99.999:
            lower = trial
        else:
            upper = trial
    print('Maximum model depth in mm',1000*lower)
    weather()

