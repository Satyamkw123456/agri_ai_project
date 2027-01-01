# Future Phase: Optional IoT & Sensor Integration Architecture (Deferred)

> **Status: DEFERRED.** No physical IoT hardware, MQTT brokers, LoRaWAN gateways, or automated irrigation/fertilizer controllers are implemented or required in the current release. All soil, fertilizer, irrigation, and crop cycle workflows operate purely on **manual farmer-entered records**.

## Future Extensibility Notes
- Existing data models (`SoilRecord`, `FertilizerApplication`, `IrrigationRecord`) already carry a `source` column (`manual` | `lab_report`), allowing a future `sensor` source without schema breakage.
- When hardware pilots begin in a later phase, keep device ingestion behind an isolated ingestion service (e.g., MQTT/HTTPS webhook -> authenticated device tokens -> validated time-series table), strictly separated from the farmer app API and manual record overrides.
- Maintain manual farmer fallback forever so connectivity or sensor failure never blocks core workflows.
