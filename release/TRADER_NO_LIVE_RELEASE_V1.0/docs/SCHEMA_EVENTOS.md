# Esquema mínimo de eventos para validação temporal

Cada evento deve conter: `provider`, `provider_event_id`, `match_id`, `event_type` (`corner`, `goal`, `shot`, `shot_on_target`, `blocked_shot`, `cross`, `red_card`, `substitution`), `team_id`, `period`, `clock_minute`, `clock_second`, `added_time_minute`, `event_timestamp_utc`, `received_at_utc`, `raw_payload_hash`.

Cada snapshot deve conter: `match_id`, `snapshot_minute`, `snapshot_timestamp_utc`, `score_home`, `score_away`, `prematch_home_1x2`, `prematch_draw_1x2`, `prematch_away_1x2`, `live_market`, `live_odds`, `home_corners_to_snapshot`, `away_corners_to_snapshot`, métricas móveis por equipe (últimos 5/10/15 minutos), cartões, substituições e metadados da fonte.

Resultados pós-marco devem ser calculados a partir dos eventos cujo timestamp seja estritamente posterior ao snapshot e dentro da janela definida. Documentar tratamento de eventos no minuto exato do marco e acréscimos.