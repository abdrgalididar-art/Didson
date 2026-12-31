package org.didson.genesis;

public final class EgoDispatch {
 public static final int REVISION = 2;
 public static int score(int[] x) {
  int v0 = x[13];
  int v1 = x[9];
  int v2 = Math.max(v0, v1);
  int v3 = x[7];
  int v4 = x[13];
  int v5 = x[0];
  int v6 = Math.min(v4, v5);
  int v7 = v3 + v6;
  int v8 = x[13];
  int v9 = x[5];
  int v10 = x[2];
  int v11 = Math.min(v9, v10);
  int v12 = 5;
  int v13 = v8 > 0 ? v11 : v12;
  int v14 = v2 > 0 ? v7 : v13;
  int v15 = x[4];
  int v16 = x[9];
  int v17 = x[0];
  int v18 = v15 > 0 ? v16 : v17;
  int v19 = x[3];
  int v20 = x[10];
  int v21 = v19 + v20;
  int v22 = v18 + v21;
  int v23 = v14 + v22;
  return v23;
 }
}
