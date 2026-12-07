import React, { useEffect, useState } from "react";
import { Button, Container, Grid, Typography } from "@mui/material";
import "../../Pages/CategoryPage/categoryPage.css";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import Metatag from "../../Component/MetaTags/Metatag";
import { getOptimizedImageUrl } from "../../utils/cloudinary";
import { ProductGridSkeleton } from "../Skeletons/ProductSkeleton";

const PAGE_SIZE = 20;

const AllSubcategoryProduct = () => {
  const { subcategoryName } = useParams();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, hasNextPage: false, hasPrevPage: false });

  useEffect(() => {
    setPage(1);
  }, [subcategoryName]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    axios
      .get(
        `https://api.assortsmachinetools.com/api/product?subcategory=${encodeURIComponent(
          subcategoryName
        )}&page=${page}&limit=${PAGE_SIZE}`,
        { signal: controller.signal }
      )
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
  }, [subcategoryName, page]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [subcategoryName, page]);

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
                color: "#1d2c59",
                fontFamily: "poppins",
                fontWeight: "600",
              }}
              variant="h4"
              mb={2}
            >
              <u>{subcategoryName} Products</u>
            </Typography>

            {loading ? (
              <ProductGridSkeleton count={8} md={3} />
            ) : data.length > 0 ? (
              <>
                <Grid container spacing={2}>
                  {data.map((item, index) => (
                    <Grid item xs={6} sm={6} md={3} key={item._id || index}>
                      <article className="card">
                        <Link
                          to={`/our-category/category/product-name/${item._id}`}
                        >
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
                            <p
                              style={{
                                color: "white",
                                maxWidth: "70%",
                                margin: "auto",
                                marginBottom: "10px",
                              }}
                            >
                              {item.productname.length > 50
                                ? `${item.productname.substring(0, 50)}...`
                                : item.productname}
                            </p>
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
              <Typography
                variant="h4"
                color={"#1d2c59"}
                textAlign={"center"}
                mt={5}
              >
                Currently Out of Stock
              </Typography>
            )}
          </Container>
        </div>
      </div>
    </>
  );
};

export default AllSubcategoryProduct;
