import React from "react";
import { Container, Grid } from "@mui/material";
import "./ProductSkeleton.css";

export const CarouselSkeleton = ({ count = 5 }) => (
  <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fit, minmax(180px, 1fr))`, gap: "16px" }}>
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="assorts-skeleton-card">
        <div className="assorts-skeleton" style={{ height: 200, width: "100%", borderRadius: 20 }} />
        <div className="assorts-skeleton" style={{ height: 18, width: "80%", margin: "12px auto 6px" }} />
        <div className="assorts-skeleton" style={{ height: 14, width: "55%", margin: "0 auto" }} />
      </div>
    ))}
  </div>
);

export const ProductGridSkeleton = ({ count = 8, md = 3 }) => (
  <Grid container spacing={2}>
    {Array.from({ length: count }).map((_, idx) => (
      <Grid item xs={6} sm={6} md={md} key={idx}>
        <div className="assorts-skeleton-card">
          <div className="assorts-skeleton" style={{ height: 180, width: "100%" }} />
          <div className="assorts-skeleton" style={{ height: 16, width: "70%", margin: "12px auto 8px" }} />
          <div className="assorts-skeleton" style={{ height: 14, width: "90%", margin: "0 auto" }} />
        </div>
      </Grid>
    ))}
  </Grid>
);

export const HotProductsSkeleton = ({ count = 2 }) => (
  <div>
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} style={{ padding: 10, marginBottom: 12 }}>
        <div className="assorts-skeleton" style={{ height: 120, width: "100%" }} />
        <div className="assorts-skeleton" style={{ height: 14, width: "75%", margin: "10px auto" }} />
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          <div className="assorts-skeleton" style={{ height: 32, width: 64 }} />
          <div className="assorts-skeleton" style={{ height: 32, width: 96 }} />
        </div>
      </div>
    ))}
  </div>
);

export const ProductDetailSkeleton = () => (
  <Container style={{ marginTop: "2rem", marginBottom: "3rem" }}>
    <Grid container spacing={3}>
      <Grid item xs={12} md={6}>
        <div className="assorts-skeleton" style={{ height: 380, width: "100%" }} />
        <Grid container spacing={2} mt={1}>
          {[0, 1, 2, 3].map((i) => (
            <Grid item xs={3} key={i}>
              <div className="assorts-skeleton" style={{ height: 80, width: "100%" }} />
            </Grid>
          ))}
        </Grid>
      </Grid>
      <Grid item xs={12} md={6}>
        <div className="assorts-skeleton" style={{ height: 36, width: "80%", marginBottom: 20 }} />
        <div className="assorts-skeleton" style={{ height: 18, width: "100%", marginBottom: 10 }} />
        <div className="assorts-skeleton" style={{ height: 18, width: "95%", marginBottom: 10 }} />
        <div className="assorts-skeleton" style={{ height: 18, width: "70%", marginBottom: 28 }} />
        <div className="assorts-skeleton" style={{ height: 48, width: 160 }} />
      </Grid>
    </Grid>
  </Container>
);
