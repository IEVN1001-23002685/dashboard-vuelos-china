# Comandos para probar todos los aeropuertos mexicanos validos
# Ejecutar uno por uno en la terminal (cada uno tarda ~3 min)
# 39 aeropuertos (6 descartados: GYM, LTO, NLD, NLU, NOG, SLW)

npx tsx test-routes.ts ACA
npx tsx test-routes.ts AGU
npx tsx test-routes.ts BJX
npx tsx test-routes.ts CJS
npx tsx test-routes.ts CME
npx tsx test-routes.ts CPE
npx tsx test-routes.ts CUL
npx tsx test-routes.ts CUN
npx tsx test-routes.ts CZM
npx tsx test-routes.ts GDL
npx tsx test-routes.ts HMO
npx tsx test-routes.ts HUX
npx tsx test-routes.ts LAP
npx tsx test-routes.ts LMM
npx tsx test-routes.ts MAM
npx tsx test-routes.ts MEX
npx tsx test-routes.ts MID
npx tsx test-routes.ts MLM
npx tsx test-routes.ts MTY
npx tsx test-routes.ts MXL
npx tsx test-routes.ts OAX
npx tsx test-routes.ts PBC
npx tsx test-routes.ts PVR
npx tsx test-routes.ts PXM
npx tsx test-routes.ts QRO
npx tsx test-routes.ts REX
npx tsx test-routes.ts SJD
npx tsx test-routes.ts SLP
npx tsx test-routes.ts TAM
npx tsx test-routes.ts TAP
npx tsx test-routes.ts TGZ
npx tsx test-routes.ts TIJ
npx tsx test-routes.ts TLC
npx tsx test-routes.ts TRC
npx tsx test-routes.ts VER
npx tsx test-routes.ts VSA
npx tsx test-routes.ts ZCL
npx tsx test-routes.ts ZIH
npx tsx test-routes.ts ZLO

# Ver resultados acumulados
npx tsx query-routes.ts
