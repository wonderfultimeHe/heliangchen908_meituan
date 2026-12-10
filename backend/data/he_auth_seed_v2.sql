-- 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
BEGIN TRANSACTION;

UPDATE he_users
SET password_hash = 'b4be63fe89f5c73e3430e9807e22720d0955a746e3e9e5f7e50a9a848a9c5fd88ad854da2be859a8e6a5eb0614ef79334e365d83ddda811cffbb838f2913da56',
    salt = '895635e6d726400511e0a2b778c497cf'
WHERE username = 'he_admin'
  AND password_hash = 'a634d871f088915ec75b2f4b6ce51c203ce03f989d9c0cc313bea3148848828ced0bd8f529e3ba02f22ddc4ad21ec54e16ee5f009f449ed9754b6a1aaa984ae6'
  AND salt = '1bdf4eab711c2a01fef4c9066aa202b5';

UPDATE he_users
SET password_hash = '3befaa978d89180e1c99c3e4ef88942e0766188aa3cd47d086aa3413673c553946870d2ebcb64ed8e6df781ad90d35fec862559697485e1120441f5f5fa6232b',
    salt = '70fe1ecdce5a4bdf7562b4a03ccc84da'
WHERE username = 'he_student01'
  AND password_hash = '2a38d11ce3dffb426b22dbe63aeb318a05a2f5554345e8a16c3d392dcd125cfa23809214ef183182a6acb36f9bd3b129c2df36776be75f57fb7be9d9fd99f81a'
  AND salt = 'e209e7712484a79c91304a8409a48845';

PRAGMA user_version = 2;
COMMIT;
