import React, { useEffect, useState } from "react";
import { Button, Container, Grid, Typography } from "@mui/material";
import "../CategoryPage/categoryPage.css";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import Metatag from "../../Component/MetaTags/Metatag";
import { getOptimizedImageUrl } from "../../utils/cloudinary";
import { ProductGridSkeleton } from "../../Component/Skeletons/ProductSkeleton";

const PAGE_SIZE = 20;

const AllProductPage = () => {
  const { _id } = useParams();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, hasNextPage: false, hasPrevPage: false });
  const [filterParam, setFilterParam] = useState(null);

  useEffect(() => {
    setPage(1);
    setFilterParam(null);
    setData([]);
  }, [_id]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    Promise.allSettled([
      axios.get(`https://api.assortsmachinetools.com/api/category/${_id}`, {
        signal: controller.signal,
      }),
      axios.get(`https://api.assortsmachinetools.com/api/subcategory/${_id}`, {
        signal: controller.signal,
      }),
    ])
      .then(([catRes, subRes]) => {
        if (controller.signal.aborted) return;
        const catName =
          catRes.status === "fulfilled" ? catRes.value.data?.data?.categoryname : null;
        const subName =
          subRes.status === "fulfilled" ? subRes.value.data?.data?.subcategoryName : null;

        if (catName) {
          setFilterParam({ key: "category", value: catName });
        } else if (subName) {
          setFilterParam({ key: "subcategory", value: subName });
        } else {
          setFilterParam({ key: null, value: null });
          setLoading(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [_id]);

  useEffect(() => {
    if (!filterParam || !filterParam.key) return;
    const controller = new AbortController();
    setLoading(true);

    const url = `https://api.assortsmachinetools.com/api/product?${filterParam.key}=${encodeURIComponent(
      filterParam.value
    )}&page=${page}&limit=${PAGE_SIZE}`;

    axios
      .get(url, { signal: controller.signal })
      .then((res) => {
        setData(Array.isArray(res.data?.data) ? res.data.data : []);
        if (res.data?.pagination) {
          setPagination(res.data.pagination);
        }
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          console.log(error);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [filterParam, page]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page, _id]);

  return (
    <>
      <Metatag
        title="Precision Machine Tools and Accessories - Quality Products by Assorts"
        description="Browse our extensive collection of precision machine tools, including lathe tool holders, rotary tables, and custom-designed accessories. Assorts offers high-quality products at competitive prices."
        keyword="Precision tools, lathe tool holders, rotary tables, custom machine tools, Assorts products, milling tools, cutting tools, DIY tools"
      />

      <div className="categoryImage">
        <div className="overlay">
          <Container>
            <Typography
              style={{
                textAlign: "center",
                color: "white",
                fontFamily: "poppins",
                fontWeight: "600",
              }}
              variant="h4"
              mb={2}
            >
              <u>{filterParam?.value ? filterParam.value : "All Products"}</u>
            </Typography>
            {loading ? (
              <ProductGridSkeleton count={8} md={3} />
            ) : data.length > 0 ? (
              <>
                <Grid container spacing={2}>
                  {data.map((item, index) => (
                    <Grid item xs={6} sm={6} md={3} key={item._id || index}>
                      <article className="card">
                        <Link to={`/our-category/category/product-name/${item._id}`}>
                          <div className="card__img">
                            <img
                              src={getOptimizedImageUrl(item.image1, { width: 400 })}
                              alt={item.productname || item.name}
                              loading="lazy"
                              decoding="async"
                            />
                          </div>
                          <div className="card__name">
                            <p style={{ margin: "0" }}>
                              {item.categoryname.length > 15
                                ? `${item.categoryname.substring(0, 15)}...`
                                : item.categoryname}
                            </p>
                          </div>
                          <div
                            className="CardContentBottom"
                            style={{
                              textAlign: "center",
                              position: "relative",
                              fontSize: "12px",
                            }}
                          >
                            <p style={{ color: "white" }}>{item.productname}</p>
                          </div>
                        </Link>
                      </article>
                    </Grid>
                  ))}
                </Grid>

                {pagination.totalPages > 1 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      gap: "12px",
                      marginTop: "24px",
                    }}
                  >
                    <Button
                      variant="contained"
                      disabled={!pagination.hasPrevPage}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Typography style={{ color: "#1d2c59", fontWeight: 600 }}>
                      Page {page} of {pagination.totalPages}
                    </Typography>
                    <Button
                      variant="contained"
                      disabled={!pagination.hasNextPage}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <Typography variant="h4" color={"white"} textAlign={"center"} mt={5}>
                Currently Out of Stock
              </Typography>
            )}
          </Container>
        </div>
      </div>
    </>
  );
};

export default AllProductPage;
