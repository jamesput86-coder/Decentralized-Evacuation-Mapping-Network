(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-ROUTE-ID u101)
(define-constant ERR-INVALID-COORDINATES u102)
(define-constant ERR-INVALID-PATH u103)
(define-constant ERR-INVALID-STATUS u104)
(define-constant ERR-INVALID-VERSION u105)
(define-constant ERR-ROUTE-ALREADY-EXISTS u106)
(define-constant ERR-ROUTE-NOT-FOUND u107)
(define-constant ERR-INVALID-TIMESTAMP u108)
(define-constant ERR-INVALID-EVENT-ID u109)
(define-constant ERR-INVALID-DESCRIPTION u110)
(define-constant ERR-INVALID-CAPACITY u111)
(define-constant ERR-UPDATE-NOT-ALLOWED u112)
(define-constant ERR-INVALID-UPDATE-PARAM u113)
(define-constant ERR-MAX-ROUTES-EXCEEDED u114)
(define-constant ERR-INVALID-ROUTE-TYPE u115)
(define-constant ERR-INVALID-LENGTH u116)
(define-constant ERR-INVALID-WIDTH u117)
(define-constant ERR-INVALID-ALTITUDE u118)
(define-constant ERR-INVALID-SPEED_LIMIT u119)
(define-constant ERR-INVALID-ACCESS_LEVEL u120)
(define-constant ERR-INVALID-HAZARD_LEVEL u121)
(define-constant ERR-INVALID-TRAFFIC u122)
(define-constant ERR-INVALID-WEATHER_IMPACT u123)
(define-constant ERR-INVALID-UPDATE_REASON u124)
(define-constant ERR-INVALID-VERIFIER u125)

(define-data-var next-route-id uint u0)
(define-data-var max-routes uint u10000)
(define-data-var storage-fee uint u500)
(define-data-var authority-contract (optional principal) none)

(define-map routes
  uint
  {
    event-id: uint,
    coordinates: (list 100 {lat: int, long: int}),
    path-description: (string-utf8 500),
    status: bool,
    version: uint,
    timestamp: uint,
    creator: principal,
    route-type: (string-utf8 50),
    length: uint,
    width: uint,
    altitude: int,
    speed-limit: uint,
    access-level: uint,
    hazard-level: uint,
    traffic: uint,
    weather-impact: uint
  }
)

(define-map routes-by-event
  uint
  (list 100 uint)
)

(define-map route-versions
  uint
  (list 50 {
    version: uint,
    timestamp: uint,
    updater: principal,
    reason: (string-utf8 200)
  })
)

(define-map route-verifiers
  uint
  (list 20 principal)
)

(define-read-only (get-route (id uint))
  (map-get? routes id)
)

(define-read-only (get-route-versions (id uint))
  (map-get? route-versions id)
)

(define-read-only (get-routes-by-event (event-id uint))
  (map-get? routes-by-event event-id)
)

(define-read-only (get-route-verifiers (id uint))
  (map-get? route-verifiers id)
)

(define-read-only (is-route-registered (event-id uint) (route-id uint))
  (is-some (index-of? (unwrap! (map-get? routes-by-event event-id) none) route-id))
)

(define-private (validate-event-id (event-id uint))
  (if (> event-id u0)
      (ok true)
      (err ERR-INVALID-EVENT-ID))
)

(define-private (validate-coordinates (coords (list 100 {lat: int, long: int})))
  (if (and (> (len coords) u0) (fold and-fold true (map validate-coord coords)))
      (ok true)
      (err ERR-INVALID-COORDINATES))
)

(define-private (validate-coord (coord {lat: int, long: int}))
  (and (>= (get lat coord) -90000000) (<= (get lat coord) 90000000)
       (>= (get long coord) -180000000) (<= (get long coord) 180000000))
)

(define-private (validate-path-description (desc (string-utf8 500)))
  (if (and (> (len desc) u0) (<= (len desc) u500))
      (ok true)
      (err ERR-INVALID-DESCRIPTION))
)

(define-private (validate-version (ver uint))
  (if (> ver u0)
      (ok true)
      (err ERR-INVALID-VERSION))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-route-type (typ (string-utf8 50)))
  (if (or (is-eq typ "road") (is-eq typ "footpath") (is-eq typ "aerial") (is-eq typ "marine"))
      (ok true)
      (err ERR-INVALID-ROUTE-TYPE))
)

(define-private (validate-length (len uint))
  (if (> len u0)
      (ok true)
      (err ERR-INVALID-LENGTH))
)

(define-private (validate-width (wid uint))
  (if (> wid u0)
      (ok true)
      (err ERR-INVALID-WIDTH))
)

(define-private (validate-altitude (alt int))
  (if (>= alt -10000)
      (ok true)
      (err ERR-INVALID-ALTITUDE))
)

(define-private (validate-speed-limit (spd uint))
  (if (<= spd u200)
      (ok true)
      (err ERR-INVALID-SPEED_LIMIT))
)

(define-private (validate-access-level (acc uint))
  (if (<= acc u5)
      (ok true)
      (err ERR-INVALID-ACCESS_LEVEL))
)

(define-private (validate-hazard-level (haz uint))
  (if (<= haz u10)
      (ok true)
      (err ERR-INVALID-HAZARD_LEVEL))
)

(define-private (validate-traffic (traf uint))
  (if (<= traf u100)
      (ok true)
      (err ERR-INVALID-TRAFFIC))
)

(define-private (validate-weather-impact (wea uint))
  (if (<= wea u10)
      (ok true)
      (err ERR-INVALID-WEATHER_IMPACT))
)

(define-private (validate-update-reason (reason (string-utf8 200)))
  (if (and (> (len reason) u0) (<= (len reason) u200))
      (ok true)
      (err ERR-INVALID-UPDATE_REASON))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p tx-sender))
      (err ERR-NOT-AUTHORIZED)
      (ok true))
)

(define-private (and-fold (prev bool) (curr bool))
  (and prev curr)
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-max-routes (new-max uint))
  (begin
    (asserts! (> new-max u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-some (var-get authority-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set max-routes new-max)
    (ok true)
  )
)

(define-public (set-storage-fee (new-fee uint))
  (begin
    (asserts! (>= new-fee u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-some (var-get authority-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set storage-fee new-fee)
    (ok true)
  )
)

(define-public (create-route
  (event-id uint)
  (coordinates (list 100 {lat: int, long: int}))
  (path-description (string-utf8 500))
  (route-type (string-utf8 50))
  (length uint)
  (width uint)
  (altitude int)
  (speed-limit uint)
  (access-level uint)
  (hazard-level uint)
  (traffic uint)
  (weather-impact uint)
)
  (let (
        (next-id (var-get next-route-id))
        (current-max (var-get max-routes))
        (authority (var-get authority-contract))
      )
    (asserts! (< next-id current-max) (err ERR-MAX-ROUTES-EXCEEDED))
    (try! (validate-event-id event-id))
    (try! (validate-coordinates coordinates))
    (try! (validate-path-description path-description))
    (try! (validate-route-type route-type))
    (try! (validate-length length))
    (try! (validate-width width))
    (try! (validate-altitude altitude))
    (try! (validate-speed-limit speed-limit))
    (try! (validate-access-level access-level))
    (try! (validate-hazard-level hazard-level))
    (try! (validate-traffic traffic))
    (try! (validate-weather-impact weather-impact))
    (let ((existing-routes (default-to (list) (map-get? routes-by-event event-id))))
      (asserts! (is-none (index-of? existing-routes next-id)) (err ERR-ROUTE-ALREADY-EXISTS))
    )
    (let ((authority-recipient (unwrap! authority (err ERR-NOT-AUTHORIZED))))
      (try! (stx-transfer? (var-get storage-fee) tx-sender authority-recipient))
    )
    (map-set routes next-id
      {
        event-id: event-id,
        coordinates: coordinates,
        path-description: path-description,
        status: true,
        version: u1,
        timestamp: block-height,
        creator: tx-sender,
        route-type: route-type,
        length: length,
        width: width,
        altitude: altitude,
        speed-limit: speed-limit,
        access-level: access-level,
        hazard-level: hazard-level,
        traffic: traffic,
        weather-impact: weather-impact
      }
    )
    (let ((existing-routes (default-to (list) (map-get? routes-by-event event-id))))
      (map-set routes-by-event event-id (append existing-routes next-id))
    )
    (map-set route-versions next-id (list {version: u1, timestamp: block-height, updater: tx-sender, reason: u"Initial creation"}))
    (map-set route-verifiers next-id (list tx-sender))
    (var-set next-route-id (+ next-id u1))
    (print { event: "route-created", id: next-id })
    (ok next-id)
  )
)

(define-public (update-route
  (route-id uint)
  (new-coordinates (list 100 {lat: int, long: int}))
  (new-path-description (string-utf8 500))
  (new-status bool)
  (update-reason (string-utf8 200))
  (new-hazard-level uint)
  (new-traffic uint)
  (new-weather-impact uint)
)
  (let ((route (map-get? routes route-id)))
    (match route
      r
        (begin
          (asserts! (is-eq (get creator r) tx-sender) (err ERR-NOT-AUTHORIZED))
          (try! (validate-coordinates new-coordinates))
          (try! (validate-path-description new-path-description))
          (try! (validate-update-reason update-reason))
          (try! (validate-hazard-level new-hazard-level))
          (try! (validate-traffic new-traffic))
          (try! (validate-weather-impact new-weather-impact))
          (let ((new-version (+ (get version r) u1)))
            (map-set routes route-id
              {
                event-id: (get event-id r),
                coordinates: new-coordinates,
                path-description: new-path-description,
                status: new-status,
                version: new-version,
                timestamp: block-height,
                creator: (get creator r),
                route-type: (get route-type r),
                length: (get length r),
                width: (get width r),
                altitude: (get altitude r),
                speed-limit: (get speed-limit r),
                access-level: (get access-level r),
                hazard-level: new-hazard-level,
                traffic: new-traffic,
                weather-impact: new-weather-impact
              }
            )
            (let ((existing-versions (default-to (list) (map-get? route-versions route-id))))
              (map-set route-versions route-id (append existing-versions {version: new-version, timestamp: block-height, updater: tx-sender, reason: update-reason}))
            )
          )
          (print { event: "route-updated", id: route-id })
          (ok true)
        )
      (err ERR-ROUTE-NOT-FOUND)
    )
  )
)

(define-public (add-verifier (route-id uint) (new-verifier principal))
  (let ((route (map-get? routes route-id)))
    (match route
      r
        (begin
          (asserts! (is-eq (get creator r) tx-sender) (err ERR-NOT-AUTHORIZED))
          (let ((existing-verifiers (default-to (list) (map-get? route-verifiers route-id))))
            (asserts! (is-none (index-of? existing-verifiers new-verifier)) (err ERR-INVALID_VERIFIER))
            (map-set route-verifiers route-id (append existing-verifiers new-verifier))
          )
          (ok true)
        )
      (err ERR-ROUTE-NOT-FOUND)
    )
  )
)

(define-public (get-route-count)
  (ok (var-get next-route-id))
)

(define-public (check-route-existence (event-id uint) (route-id uint))
  (ok (is-route-registered event-id route-id))
)