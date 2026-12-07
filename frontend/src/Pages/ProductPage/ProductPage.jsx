import React, { useEffect, useState } from "react";
import Slider from "react-slick";
import "../ProductPage/ProductPage.css";
import axios from "axios";
import { getOptimizedImageUrl } from "../../utils/cloudinary";

function ProductPage() {
  const [data, setData] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    axios
      .get("https://api.assortsmachinetools.com/api/banner", {
        signal: controller.signal,
      })
      .then((res) => {
        setData(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          console.log(error);
        }
      });

    return () => controller.abort();
  }, []);

  const settingsCarousel = {
    dots: true,
    infinite: data.length > 1,
    autoplay: data.length > 1,
    slidesToShow: 1,
    slidesToScroll: 1,
    autospeed: 2000,
    speed: 500,
  };

  return (
    <div>
      <Slider style={{ width: "100%", overflow: "hidden" }} {...settingsCarousel}>
        {data.map((banner, index) => (
          <div key={banner._id || index}>
            <img
              width={"100%"}
              src={getOptimizedImageUrl(banner.image, { width: 1600 })}
              alt={`banner-${index}`}
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
              decoding="async"
            />
          </div>
        ))}
      </Slider>
    </div>
  );
}

export default React.memo(ProductPage);
