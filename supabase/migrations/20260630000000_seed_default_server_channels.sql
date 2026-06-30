-- Seed a default server + default channels on a fresh Kizuna instance.
-- Runs only when there is no server yet (NOT EXISTS guard), so it is safe to
-- run on an already-populated database without duplicating anything.
--
-- Default channels created for every new server: kurallar, genel, log.

do $$
declare
  v_server_id bigint;
begin
  -- Only seed if this is a fresh instance (no server configured yet).
  if not exists (select 1 from public.server_details) then

    insert into public.server_details (server_name, welcome_channel, log_channel, log_enabled)
    values ('Kizuna Server', 'genel', 'log', true)
    returning id into v_server_id;

    insert into public.channels
      (channel_name, channel_type, channel_description, channel_permissions, power_level, index, cooldown, server_id)
    values
      (
        'kurallar', 'text', 'Sunucu kuralları',
        '{"view_channel": true, "read_history": true, "send_message": false, "send_media": false, "join_vc": false}'::jsonb,
        100, 1, 0, v_server_id
      ),
      (
        'genel', 'text', 'Genel sohbet',
        '{"view_channel": true, "read_history": true, "send_message": true, "send_media": true, "join_vc": false}'::jsonb,
        100, 2, 0, v_server_id
      ),
      (
        'log', 'text', 'Sunucu kayıtları',
        '{"view_channel": true, "read_history": true, "send_message": false, "send_media": false, "join_vc": false}'::jsonb,
        100, 3, 0, v_server_id
      );

    raise notice 'Seeded default server (id=%) with channels: kurallar, genel, log', v_server_id;
  else
    raise notice 'Server already exists — skipping default seed.';
  end if;
end $$;
